import { Subtitle1 } from '@fluentui/react-components';
import type { FightSnapshot } from '../../controller/fightController';
import { endReason } from './endReason';

/** How the fight stands: the clock, the result and what decided it. */
export function FightStatus({ snapshot }: { snapshot: FightSnapshot }) {
  const { status, now, enraged, replaying, units } = snapshot;
  const inProgress = status === 'running' || status === 'paused';

  return (
    <div className="fight-status">
      <Subtitle1 as="h2">
        {status === 'ready' && 'Keep your party alive'}
        {status === 'running' && `${(now / 1000).toFixed(0)}s`}
        {status === 'paused' && 'Paused'}
        {status === 'completed' && 'Victory'}
        {status === 'failed' && 'Defeat'}
      </Subtitle1>
      {inProgress && enraged && (
        <p className="enrage-active">
          {Object.values(units)
            .filter((unit) => unit.team === 'enemy')
            .map((unit) => unit.name)
            .join(' and ')}{' '}
          enraged!
        </p>
      )}
      {!inProgress && status !== 'ready' && <p className="end-reason">{endReason(snapshot)}</p>}
      {replaying && <p className="replay-note">Replay of your last attempt</p>}
    </div>
  );
}
