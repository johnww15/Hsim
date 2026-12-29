import { summarise } from '../../../analytics';
import type { FightReport } from '../../controller/fightController';
import { FightGraph } from './FightGraph';
import { clock, namesIn } from './reportNames';

const whole = (value: number) => Math.round(value);

export function FightStatistics({ report }: { report: FightReport }) {
  const { events, encounter } = report;
  const { unitName, actionName } = namesIn(report);
  const partyIds = encounter.units.filter((unit) => unit.team === 'party').map((unit) => unit.id);
  const summary = summarise(events, encounter.healerId, partyIds);
  const healing = summary.effective + summary.overheal;
  const wasted = healing === 0 ? 0 : whole((summary.overheal / healing) * 100);
  const deaths = summary.units.filter((unit) => unit.diedAt !== null).length;
  const totals = [
    ['Total healing', whole(healing)],
    ['Effective', whole(summary.effective)],
    ['Overhealing', `${whole(summary.overheal)} (${wasted}%)`],
    ['Shielded', whole(summary.absorbed)],
    ['Mana spent', summary.mana],
    ['Deaths', deaths],
  ] as const;

  return (
    <>
      <FightGraph report={report} />
      <dl className="totals">
        {totals.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <table
        className="stats"
        aria-label="Abilities"
      >
        <thead>
          <tr>
            {['Ability', 'Uses', 'Mana', 'Healed', 'Over', 'Shielded'].map((heading) => (
              <th key={heading}>{heading}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {summary.abilities.map((row) => (
            <tr key={row.id}>
              <th>{actionName(row.id)}</th>
              <td>{row.uses}</td>
              <td>{row.mana}</td>
              <td>{whole(row.effective)}</td>
              <td>{whole(row.overheal)}</td>
              <td>{whole(row.absorbed)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <table
        className="stats"
        aria-label="Party"
      >
        <thead>
          <tr>
            {['Member', 'Damage taken', 'Healed', 'Over', 'Shielded', 'Died'].map((heading) => (
              <th key={heading}>{heading}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {summary.units.map((row) => (
            <tr key={row.id}>
              <th>{unitName(row.id)}</th>
              <td>{whole(row.damageTaken)}</td>
              <td>{whole(row.effective)}</td>
              <td>{whole(row.overheal)}</td>
              <td>{whole(row.absorbed)}</td>
              <td>{row.diedAt === null ? '' : clock(row.diedAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
