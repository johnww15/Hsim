import { Button, Subtitle1 } from '@fluentui/react-components';
import { useMemo, useState } from 'react';
import { useKeybinds } from '../../input';
import type { FightController } from '../controller/fightController';
import { useFight } from '../hooks/useFight';
import { AbilityButton } from './AbilityButton';
import { Bar } from './Bar';
import { CastBar } from './CastBar';
import { PartyFrame } from './PartyFrame';

export function FightScreen({ controller }: { controller: FightController }) {
  const snapshot = useFight(controller);
  const [targetId, setTargetId] = useState('');
  const { encounter } = controller;
  const { status, units, now } = snapshot;

  const healer = units[encounter.healerId]!;
  const party = Object.values(units).filter((unit) => unit.team === 'party' && unit !== healer);
  const enemies = Object.values(units).filter((unit) => unit.team === 'enemy');
  const inProgress = status === 'running' || status === 'paused';
  const gcdLeft = Math.max(0, healer.gcdEndsAt - now) / (encounter.gcdMs || 1);

  const bindings = useMemo(() => {
    const keys: Record<string, () => void> = { p: () => controller.togglePause() };
    encounter.abilities.forEach((ability, index) => {
      keys[String(index + 1)] = () => controller.cast(ability.id, targetId);
    });
    return keys;
  }, [controller, encounter, targetId]);
  useKeybinds(bindings);

  return (
    <div className="fight">
      {enemies.map((enemy) => (
        <div key={enemy.id}>
          <span>{enemy.name}</span>
          <Bar label={`${enemy.name} health`} value={enemy.health} max={enemy.maxHealth} kind="enemy" />
        </div>
      ))}

      <Subtitle1 as="h2" align="center">
        {status === 'ready' && 'Keep the tank alive'}
        {status === 'running' && `${(now / 1000).toFixed(0)}s`}
        {status === 'paused' && 'Paused'}
        {status === 'completed' && 'Victory'}
        {status === 'failed' && 'Defeat'}
      </Subtitle1>

      {party.map((unit) => (
        <PartyFrame
          key={unit.id}
          unit={unit}
          selected={unit.id === targetId}
          onSelect={setTargetId}
        />
      ))}

      <CastBar
        snapshot={snapshot}
        healer={healer}
        abilityName={(id) => encounter.abilities.find((ability) => ability.id === id)?.name ?? id}
      />
      <Bar label="Mana" value={healer.mana} max={healer.maxMana} kind="mana" />

      <div className="row">
        {encounter.abilities.map((ability, index) => (
          <AbilityButton
            key={ability.id}
            ability={ability}
            hotkey={String(index + 1)}
            cooldown={inProgress ? gcdLeft : 0}
            affordable={healer.mana >= ability.manaCost}
            onUse={() => controller.cast(ability.id, targetId)}
          />
        ))}
      </div>

      <div className="row">
        {status === 'ready' && (
          <Button appearance="primary" onClick={() => controller.start()}>
            Start
          </Button>
        )}
        {inProgress && (
          <Button onClick={() => controller.togglePause()}>
            {status === 'paused' ? 'Resume (P)' : 'Pause (P)'}
          </Button>
        )}
        {status !== 'ready' && <Button onClick={() => controller.restart()}>Restart</Button>}
      </div>
    </div>
  );
}
