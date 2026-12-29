import { Subtitle1 } from '@fluentui/react-components';
import type { FightSnapshot } from '../../controller/fightController';

/** The clock, and anything that changes how the fight is going. */
export function FightStatus({ snapshot }: { snapshot: FightSnapshot }) {
  const { status, now, enraged, replaying, units } = snapshot;
  const inProgress = status === 'running' || status === 'paused';

  return (
    <div className="fight-status">
      <Subtitle1 as="h2">
        {status === 'ready' ? 'Keep your party alive' : `${(now / 1000).toFixed(0)}s`}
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
      {replaying && <p className="replay-note">Replay of your last attempt</p>}
    </div>
  );
}
