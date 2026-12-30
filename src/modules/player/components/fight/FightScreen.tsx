import { useState } from 'react';
import { classById } from '../../../encounters';
import { createMemoryBindingStore, type BindingStore } from '../../../input';
import type { FightController } from '../../controller/fightController';
import { useFight } from '../../hooks/useFight';
import { useFightKeys } from '../../hooks/useFightKeys';
import { AbilityBar } from '../actionBar/AbilityBar';
import { Bar } from './Bar';
import { BossCastBar } from './BossCastBar';
import { CastBar } from './CastBar';
import type { DialogName } from '../dialogs/dialogName';
import { FightMenus } from '../dialogs/FightMenus';
import { DodgeGrid } from '../encounter/DodgeGrid';
import { FightControls } from './FightControls';
import { FightStatus } from './FightStatus';
import { ResourceBars } from './ResourceBars';
import { PartyFrame } from '../party/PartyFrame';
import { SkippedCasts } from './SkippedCasts';
import { Timeline } from '../encounter/Timeline';

interface FightScreenProps {
  controller: FightController;
  bindingStore?: BindingStore;
}

export function FightScreen(props: FightScreenProps) {
  const { controller } = props;
  const [bindingStore] = useState(() => props.bindingStore ?? createMemoryBindingStore());
  const snapshot = useFight(controller);
  const [targetId, setTargetId] = useState('');
  const [hoveredId, setHoveredId] = useState('');
  const [dialog, setDialog] = useState<DialogName | null>(null);
  /** How often each slot has been used, so its button can flash each time. */
  const [presses, setPresses] = useState<Record<number, number>>({});
  const { encounter, status, units, now } = snapshot;

  const healer = units[encounter.healerId]!;
  const party = Object.values(units).filter((unit) => unit.team === 'party');
  const enemies = Object.values(units).filter((unit) => unit.team === 'enemy');
  const inProgress = status === 'running' || status === 'paused';
  const profile = classById(snapshot.classId)!;

  // Keys go to the frame under the pointer first, without changing the target.
  const keyTargetId = hoveredId || targetId;
  function castFrom(abilityId: string | null, onTarget: string) {
    // An empty slot, or an ability put there after this round began, does nothing.
    if (encounter.abilities.some((ability) => ability.id === abilityId)) {
      controller.cast(abilityId!, onTarget);
    }
  }
  /** By key or by click. The flash shows the press arrived, even if the cast is refused. */
  function pressSlot(slot: number, onTarget: string) {
    if (status === 'running' && snapshot.bar[slot]) {
      setPresses((counts) => ({ ...counts, [slot]: (counts[slot] ?? 0) + 1 }));
    }
    castFrom(snapshot.bar[slot] ?? null, onTarget);
  }
  const keys = useFightKeys({
    store: bindingStore,
    enabled: dialog === null,
    onSlot: (slot) => pressSlot(slot, keyTargetId),
    onMove: (direction) => controller.move(direction),
    onTargetSelf: () => setTargetId(healer.id),
    onPause: () => controller.togglePause(),
  });
  function openDialog(name: DialogName | null) {
    // A fight does not carry on behind a dialog.
    if (name && status === 'running') {
      controller.togglePause();
    }
    setDialog(name);
  }
  const abilityName = (id: string) =>
    [...encounter.abilities, ...encounter.mechanics].find((entry) => entry.id === id)?.name ?? id;

  return (
    <div className="arena">
      <div className="toolbar">
        <FightControls
          controller={controller}
          snapshot={snapshot}
          pauseKey={keys.pauseKey}
          onOpen={openDialog}
        />
      </div>

      <div className="fight">
        {enemies.map((enemy) => (
          <div key={enemy.id}>
            <span>{enemy.name}</span>
            <Bar
              label={`${enemy.name} health`}
              value={enemy.health}
              max={enemy.maxHealth}
              kind="enemy"
            />
          </div>
        ))}
        <BossCastBar
          encounter={encounter}
          now={now}
          inProgress={inProgress}
        />
        <FightStatus snapshot={snapshot} />
      </div>

      <div className="battlefield">
        <div className="party">
          {party.map((unit) => (
            <PartyFrame
              key={unit.id}
              unit={unit}
              now={now}
              abilityName={abilityName}
              profile={profile}
              selected={unit.id === targetId}
              onSelect={setTargetId}
              onHover={setHoveredId}
            />
          ))}
        </div>
        {!encounter.noGrid && (
          <DodgeGrid
            size={encounter.gridSize}
            position={healer.position}
            pools={snapshot.pools}
            now={now}
          />
        )}
        <Timeline
          encounter={encounter}
          now={now}
        />
      </div>

      <div className="fight">
        <CastBar
          snapshot={snapshot}
          healer={healer}
          abilityName={abilityName}
        />
        <ResourceBars healer={healer} />
      </div>

      <div className="action-bar">
        <AbilityBar
          bar={snapshot.bar}
          abilities={snapshot.abilities}
          looks={profile.looks}
          hotkey={keys.hotkey}
          caster={healer}
          now={now}
          gcdMs={encounter.gcdMs}
          inProgress={inProgress}
          presses={presses}
          onUse={(slot) => pressSlot(slot, targetId)}
          onAssign={(slot, abilityId) => controller.setSlot(slot, abilityId)}
        />
        {status === 'ready' && <p className="bar-hint">Click a slot to change its ability.</p>}
        <SkippedCasts
          skipped={snapshot.skipped}
          abilityName={abilityName}
        />
      </div>

      <FightMenus
        controller={controller}
        snapshot={snapshot}
        keys={keys}
        dialog={dialog}
        onDialog={openDialog}
        abilityName={abilityName}
      />
    </div>
  );
}
