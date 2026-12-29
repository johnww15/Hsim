import { useState } from 'react';
import { HEALER_CLASSES } from '../../../encounters';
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
  const { encounter, status, units, now } = snapshot;

  const healer = units[encounter.healerId]!;
  const party = Object.values(units).filter((unit) => unit.team === 'party');
  const enemies = Object.values(units).filter((unit) => unit.team === 'enemy');
  const inProgress = status === 'running' || status === 'paused';
  const profile = HEALER_CLASSES.find((entry) => entry.id === snapshot.classId)!;

  // Keys go to the frame under the pointer first, without changing the target.
  const keyTargetId = hoveredId || targetId;
  function castFrom(abilityId: string | null, onTarget: string) {
    // An empty slot, or an ability put there after this round began, does nothing.
    if (encounter.abilities.some((ability) => ability.id === abilityId)) {
      controller.cast(abilityId!, onTarget);
    }
  }
  const keys = useFightKeys({
    store: bindingStore,
    enabled: dialog === null,
    onSlot: (slot) => castFrom(snapshot.bar[slot] ?? null, keyTargetId),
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
        <DodgeGrid
          size={encounter.gridSize}
          position={healer.position}
          pools={snapshot.pools}
          now={now}
        />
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
        <Bar
          label="Mana"
          value={healer.mana}
          max={healer.maxMana}
          kind="mana"
        />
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
          onUse={(abilityId) => castFrom(abilityId, targetId)}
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
