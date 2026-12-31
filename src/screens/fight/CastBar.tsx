import type { Unit } from '../../rules/units';
import type { FightSnapshot } from '../controller/fightController';
import { Bar } from '../shared/Bar';
import { rejectionText } from './rejectionText';

const MESSAGE_MS = 1500;

interface CastBarProps {
  snapshot: FightSnapshot;
  /** Shares the row under the bar with the messages. */
  children: React.ReactNode;
  healer: Unit;
  abilityName: (abilityId: string) => string;
}

export function CastBar({ snapshot, healer, abilityName, children }: CastBarProps) {
  const { rejection, now, status } = snapshot;
  // A cast still in progress when the fight ends never lands, so it is not shown.
  const casting = status === 'running' || status === 'paused' ? healer.casting : null;
  const message =
    rejection && now - rejection.time < MESSAGE_MS ? rejectionText(rejection.reason) : '';

  return (
    <div className="cast-area">
      {/* Kept while empty, so the row below stays put. */}
      <div className="cast-slot">
        {casting && (
          <Bar
            label="Cast"
            kind="cast"
            // A channel drains, a cast fills.
            value={casting.channelled ? casting.endsAt - now : now - casting.startedAt}
            max={casting.endsAt - casting.startedAt}
            text={`${abilityName(casting.abilityId)} ${((casting.endsAt - now) / 1000).toFixed(1)}s`}
          />
        )}
      </div>
      <div className="cast-notes">
        {children}
        <p
          className="cast-message"
          role="status"
        >
          {message}
        </p>
      </div>
    </div>
  );
}
