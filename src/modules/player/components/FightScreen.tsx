import { Subtitle1 } from '@fluentui/react-components';
import { useCallback, useMemo, useState } from 'react';
import { useKeybinds } from '../../input';
import type { FightController } from '../controller/fightController';
import { useFight } from '../hooks/useFight';
import { AbilityBar } from './AbilityBar';
import { AbilityChoice } from './AbilityChoice';
import { Bar } from './Bar';
import { CastBar } from './CastBar';
import { endReason } from './endReason';
import { FightControls } from './FightControls';
import { PartyFrame } from './PartyFrame';
import { SkippedCasts } from './SkippedCasts';
import { Timeline } from './Timeline';
import { Tutorial } from './Tutorial';

const NO_BINDINGS: Record<string, () => void> = {};

export function FightScreen({ controller }: { controller: FightController }) {
  const snapshot = useFight(controller);
  const [targetId, setTargetId] = useState('');
  const [hoveredId, setHoveredId] = useState('');
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const { encounter, status, units, now, replaying } = snapshot;

  const healer = units[encounter.healerId]!;
  const party = Object.values(units).filter((unit) => unit.team === 'party');
  const enemies = Object.values(units).filter((unit) => unit.team === 'enemy');
  const inProgress = status === 'running' || status === 'paused';

  // Keys go to the frame under the pointer first, without changing the target.
  const keyTargetId = hoveredId || targetId;
  // An ability keeps its key however many others are left out.
  const hotkey = useCallback(
    (abilityId: string) =>
      String(controller.abilities.findIndex((ability) => ability.id === abilityId) + 1),
    [controller],
  );
  const bindings = useMemo(() => {
    const keys: Record<string, () => void> = { p: () => controller.togglePause() };
    encounter.abilities.forEach((ability) => {
      keys[hotkey(ability.id)] = () => controller.cast(ability.id, keyTargetId);
    });
    return keys;
  }, [controller, encounter, keyTargetId, hotkey]);
  // The fight keys must not act behind the tutorial.
  useKeybinds(tutorialOpen ? NO_BINDINGS : bindings);
  function showTutorial(open: boolean) {
    // Stays paused after closing, so the player chooses when to carry on.
    if (open && status === 'running') controller.togglePause();
    setTutorialOpen(open);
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
          hotkey={hotkey}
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
        <FightControls controller={controller} snapshot={snapshot} />
        <Tutorial
          encounter={{ ...encounter, abilities: controller.abilities }}
          open={tutorialOpen}
          onOpenChange={showTutorial}
        />
        <SkippedCasts skipped={snapshot.skipped} abilityName={abilityName} />
      </div>
      <Timeline encounter={encounter} now={now} />
    </div>
  );
}
