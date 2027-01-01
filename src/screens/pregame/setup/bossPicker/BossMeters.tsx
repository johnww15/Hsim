import type { MechanicThreat } from '../../../../rules/fight';
import { BOSS_METERS, METER_MAX, type BossProfile } from '../../../../content';

interface BossMetersProps {
  meters: BossProfile['meters'];
  /** What nothing left in the fight brings. */
  silenced: ReadonlySet<MechanicThreat>;
}

/** How much of each kind of trouble the fight has, as rows of blocks. */
export function BossMeters({ meters, silenced }: BossMetersProps) {
  return (
    <div className="boss-meters">
      {BOSS_METERS.map(({ id, title }) => {
        const unavailable = silenced.has(id);
        const rating = unavailable ? 0 : meters[id];
        return (
          <div
            key={id}
            className={unavailable ? 'meter-row meter-unavailable' : 'meter-row'}
          >
            <span>{title}</span>
            <span
              className="meter-blocks"
              role="meter"
              aria-label={title}
              aria-valuemin={0}
              aria-valuemax={METER_MAX}
              aria-valuenow={rating}
              aria-valuetext={unavailable ? 'Not in this fight' : `${rating} of ${METER_MAX}`}
            >
              {Array.from({ length: METER_MAX }, (_, level) => (
                <span
                  key={level}
                  className={level < rating ? 'meter-filled' : undefined}
                />
              ))}
            </span>
          </div>
        );
      })}
    </div>
  );
}
