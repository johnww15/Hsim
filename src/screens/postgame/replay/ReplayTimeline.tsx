import { Field, Select } from '@fluentui/react-components';
import type { Ability } from '../../../rules/casting';
import type { Look } from '../../../content';
import type { Unit } from '../../../rules/units';
import type { FightSnapshot } from '../../controller/fightController';
import { SPEEDS } from '../../shared/choices';
import { AbilityIcon } from '../../shared/icons/AbilityIcon';
import { feedDistances } from './feedDistances';
import { rejectionText } from '../../shared/rejectionText';

interface ReplayTimelineProps {
  snapshot: FightSnapshot;
  looks: Record<string, Look>;
  onSpeed: (speed: number) => void;
}

/** Where presses come in, from the right edge, so the newest icon is not cut. */
const ENTRY = 40;

function targetName(ability: Ability | undefined, target: Unit | undefined) {
  return ability?.target === 'group' ? 'Group' : (target?.name ?? '');
}

/** The presses of the attempt as the replay makes them, newest on the right. */
export function ReplayTimeline({ snapshot, looks, onSpeed }: ReplayTimelineProps) {
  const { presses, abilities, units, now, speed } = snapshot;
  const distances = feedDistances(
    presses.map((press) => press.time),
    now,
  );

  return (
    <div className="replay">
      <Field label="Speed">
        <Select
          value={String(speed)}
          onChange={(_, data) => onSpeed(Number(data.value))}
        >
          {SPEEDS.map(({ value, name }) => (
            <option
              key={value}
              value={value}
            >
              {name}
            </option>
          ))}
        </Select>
      </Field>
      <div
        className="replay-track"
        role="region"
        aria-label="Your casts"
      >
        <span
          className="replay-now"
          style={{ right: ENTRY }}
        />
        <ul>
          {distances.map((distance, index) => {
            const press = presses[index]!;
            const ability = abilities.find((entry) => entry.id === press.abilityId);
            const look = looks[press.abilityId];
            const target = targetName(ability, units[press.targetId]);
            const label = [
              `${(press.time / 1000).toFixed(1)}s ${ability?.name ?? press.abilityId}`,
              target && `on ${target}`,
              press.refused && `(${rejectionText(press.refused)})`,
            ]
              .filter(Boolean)
              .join(' ');
            return (
              <li
                key={index}
                className={press.refused ? 'replay-press replay-press-refused' : 'replay-press'}
                style={{ right: ENTRY + distance }}
                aria-label={label}
                title={label}
              >
                <span className={`replay-tile tone-${look?.tone}`}>
                  {look && <AbilityIcon icon={look.icon} />}
                </span>
                <span>{target}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
