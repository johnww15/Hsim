import { combatLog } from '../../../rules/reports';
import type { FightReport } from '../../controller/fightController';
import { clock, namesIn, steadyIds } from './reportNames';

/** The most lines shown, keeping the latest, which is where a loss is decided. */
const LIMIT = 500;

export function FightLog({ report }: { report: FightReport }) {
  const { events, abilities } = report;
  const entries = combatLog(events, {
    ...namesIn(report),
    channelledIds: new Set(abilities.filter((ability) => ability.channel).map((a) => a.id)),
    steadyIds: steadyIds(report),
  });
  const shown = entries.slice(-LIMIT);

  return (
    <>
      <p className="log-note">
        Steady damage is left out.
        {shown.length < entries.length && ` Showing the last ${LIMIT} of ${entries.length} lines.`}
      </p>
      <ol
        className="log"
        aria-label="Combat log"
      >
        {shown.map((entry, i) => (
          <li key={i}>
            <span>{clock(entry.time)}</span> {entry.text}
          </li>
        ))}
      </ol>
    </>
  );
}
