import { Subtitle1 } from '@fluentui/react-components';
import { useState } from 'react';
import { createMemoryBindingStore, type BindingStore } from '../../input';
import type { FightController } from '../controller/fightController';
import { useFight } from '../hooks/useFight';
import { useFightKeys } from '../hooks/useFightKeys';
import { AbilityBar } from './AbilityBar';
import { AbilityChoice } from './AbilityChoice';
import { Bar } from './Bar';
import { CastBar } from './CastBar';
import { endReason } from './endReason';
import { FightControls } from './FightControls';
import { KeyBindings } from './KeyBindings';
import { PartyFrame } from './PartyFrame';
import { SkippedCasts } from './SkippedCasts';
import { Timeline } from './Timeline';
import { Tutorial } from './Tutorial';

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
  const [dialog, setDialog] = useState<'tutorial' | 'keys' | null>(null);
  const { encounter, status, units, now, replaying } = snapshot;

  const healer = units[encounter.healerId]!;
  const party = Object.values(units).filter((unit) => unit.team === 'party');
  const enemies = Object.values(units).filter((unit) => unit.team === 'enemy');
  const inProgress = status === 'running' || status === 'paused';

  // Keys go to the frame under the pointer first, without changing the target.
  const keyTargetId = hoveredId || targetId;
  const keys = useFightKeys({
    abilities: controller.abilities,
    store: bindingStore,
    enabled: dialog === null,
    onAbility: (abilityId) => {
      // An ability left out of this round does nothing.
      if (encounter.abilities.some((ability) => ability.id === abilityId)) {
        controller.cast(abilityId, keyTargetId);
      }
    },
    onTargetSelf: () => setTargetId(healer.id),
    onPause: () => controller.togglePause(),
  });
  function showDialog(name: 'tutorial' | 'keys', open: boolean) {
    // Stays paused after closing, so the player chooses when to carry on.
    if (open && status === 'running') controller.togglePause();
    setDialog(open ? name : null);
  }
  const abilityName = (id: string) =>
    [...encounter.abilities, ...(encounter.script ?? [])].find((entry) => entry.id === id)?.name ?? id;

  return (
    <div className="arena">
      <div className="fight">
        {enemies.map((enemy) => (
          <div key={enemy.id}>
            <span>{enemy.name}</span>
            <Bar label={`${enemy.name} health`} value={enemy.health} max={enemy.maxHealth} kind="enemy" />
          </div>
        ))}

        <Subtitle1 as="h2" align="center">
          {status === 'ready' && 'Keep your party alive'}
          {status === 'running' && `${(now / 1000).toFixed(0)}s`}
          {status === 'paused' && 'Paused'}
          {status === 'completed' && 'Victory'}
          {status === 'failed' && 'Defeat'}
        </Subtitle1>
        {inProgress && snapshot.enraged && <p className="enrage-active">The boss is enraged!</p>}
        {!inProgress && status !== 'ready' && <p className="end-reason">{endReason(snapshot)}</p>}
        {replaying && <p className="replay-note">Replay of your last attempt</p>}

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

        <CastBar
          snapshot={snapshot}
          healer={healer}
          abilityName={abilityName}
        />
        <Bar label="Mana" value={healer.mana} max={healer.maxMana} kind="mana" />

        <AbilityBar
          abilities={encounter.abilities}
          hotkey={keys.hotkey}
          caster={healer}
          now={now}
          gcdMs={encounter.gcdMs}
          inProgress={inProgress}
          onUse={(abilityId) => controller.cast(abilityId, targetId)}
        />

        {!inProgress && (
          <AbilityChoice
            abilities={controller.abilities}
            chosen={snapshot.chosen}
            onChange={(abilityIds) => controller.chooseAbilities(abilityIds)}
          />
        )}
        <FightControls controller={controller} snapshot={snapshot} pauseKey={keys.pauseKey} />
        <Tutorial
          encounter={{ ...encounter, abilities: controller.abilities }}
          pauseKey={keys.pauseKey}
          selfKey={keys.selfKey}
          open={dialog === 'tutorial'}
          onOpenChange={(open) => showDialog('tutorial', open)}
        />
        <KeyBindings
          actions={keys.actions}
          bindings={keys.bindings}
          onRebind={keys.rebind}
          onReset={keys.reset}
          open={dialog === 'keys'}
          onOpenChange={(open) => showDialog('keys', open)}
        />
        <SkippedCasts skipped={snapshot.skipped} abilityName={abilityName} />
      </div>
      <Timeline encounter={encounter} now={now} />
    </div>
  );
}
