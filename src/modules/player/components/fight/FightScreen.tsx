import { useState } from 'react';
import { createMemoryBindingStore, type BindingStore } from '../../../input';
import type { FightController } from '../../controller/fightController';
import { useFight } from '../../hooks/useFight';
import { useFightKeys } from '../../hooks/useFightKeys';
import { AbilityBar } from '../actionBar/AbilityBar';
import { Bar } from './Bar';
import { CastBar } from './CastBar';
import { DodgeGrid } from '../encounter/DodgeGrid';
import { FightControls } from './FightControls';
import { FightStatus } from './FightStatus';
import { KeyBindings } from '../dialogs/KeyBindings';
import { MechanicSwitches } from '../dialogs/MechanicSwitches';
import { PartyFrame } from '../party/PartyFrame';
import { Results } from '../results/Results';
import { SkippedCasts } from './SkippedCasts';
import { Timeline } from '../encounter/Timeline';
import { Tutorial } from '../dialogs/Tutorial';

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
  const [dialog, setDialog] = useState<'tutorial' | 'keys' | 'mechanics' | 'results' | null>(null);
  const { encounter, status, units, now } = snapshot;

  const healer = units[encounter.healerId]!;
  const party = Object.values(units).filter((unit) => unit.team === 'party');
  const enemies = Object.values(units).filter((unit) => unit.team === 'enemy');
  const inProgress = status === 'running' || status === 'paused';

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
  function showDialog(name: 'tutorial' | 'keys' | 'mechanics' | 'results', open: boolean) {
    // Stays paused after closing, so the player chooses when to carry on.
    if (open && status === 'running') {
      controller.togglePause();
    }
    setDialog(open ? name : null);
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
        />
        {(status === 'completed' || status === 'failed') && (
          <Results
            report={controller.report}
            open={dialog === 'results'}
            onOpenChange={(open) => showDialog('results', open)}
          />
        )}
        <Tutorial
          encounter={{ ...encounter, abilities: controller.abilities }}
          pauseKey={keys.pauseKey}
          selfKey={keys.selfKey}
          moveKeys={keys.moveKeys}
          open={dialog === 'tutorial'}
          onOpenChange={(open) => showDialog('tutorial', open)}
        />
        <MechanicSwitches
          mechanics={controller.switchable}
          off={snapshot.off}
          locked={inProgress}
          onSwitch={(id, on) => controller.setMechanic(id, on)}
          open={dialog === 'mechanics'}
          onOpenChange={(open) => showDialog('mechanics', open)}
        />
        <KeyBindings
          actions={keys.actions}
          bindings={keys.bindings}
          onRebind={keys.rebind}
          onReset={keys.reset}
          open={dialog === 'keys'}
          onOpenChange={(open) => showDialog('keys', open)}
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
              selected={unit.id === targetId}
              onSelect={setTargetId}
              onHover={setHoveredId}
            />
          ))}
        </div>
        <DodgeGrid
          position={healer.position}
          pools={snapshot.pools}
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
          abilities={controller.abilities}
          hotkey={keys.hotkey}
          caster={healer}
          now={now}
          gcdMs={encounter.gcdMs}
          inProgress={inProgress}
          onUse={(abilityId) => castFrom(abilityId, targetId)}
          onAssign={(slot, abilityId) => controller.setSlot(slot, abilityId)}
        />
        {!inProgress && <p className="bar-hint">Click a slot to change its ability.</p>}
        <SkippedCasts
          skipped={snapshot.skipped}
          abilityName={abilityName}
        />
      </div>
    </div>
  );
}
