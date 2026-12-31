import { useShiftHeld } from '../../browser/controls';
import {
  seconds,
  statsOf,
  WEAVE_SHORT,
  weaveGuide,
  type Ability,
  type Stat,
} from '../../rules/casting';
import type { Look } from '../../content';
import { AbilityIcon } from '../shared/AbilityIcon';
import { costText } from './costText';

const TARGETS: Record<Ability['target'], string> = {
  ally: 'One ally',
  group: 'Whole group',
  self: 'Yourself',
  enemy: 'Enemy',
};

function castText({ castMs, channel }: Ability): string {
  if (castMs === 0) {
    return 'Instant';
  }
  return `${seconds(castMs)} ${channel ? 'channel' : 'cast'}`;
}

function costLine(cost: Ability['cost']): string {
  const text = costText(cost);
  return text === 'No cost' ? text : `Cost: ${text}`;
}

/** The numbers come from the definition, so edited settings show correctly. */
function rowsOf(ability: Ability) {
  const toGroup = ability.target === 'group';
  const { channel } = ability;
  // A channel lands its numbers again and again, so each says how often.
  const often = channel ? ` every ${seconds(channel.tickMs)}` : '';
  const rows = ability.effects
    .flatMap((effect) => statsOf(effect, toGroup))
    .map(([label, value]): Stat => [label, `${value}${often}`]);
  if (ability.extraTargets) {
    rows.push(['Additional targets', `+${ability.extraTargets}`]);
  }
  if (ability.weave?.leaves) {
    rows.push(['Weaves', WEAVE_SHORT[ability.weave.leaves]]);
  }
  return rows;
}

interface AbilityTooltipProps {
  ability: Ability;
  look: Look | undefined;
  /** The class's abilities, as what one does can depend on the one before. */
  abilities: Ability[];
}

/** Laid out in the same order for every ability, so the eye knows where to look. */
export function AbilityTooltip({ ability, look, abilities }: AbilityTooltipProps) {
  const shift = useShiftHeld();
  // Only a class that weaves has enough to say to need a fuller view, so far.
  const layered = abilities.some((each) => each.weave?.leaves);
  const rows = rowsOf(ability);
  const guide = layered && shift ? weaveGuide(ability, abilities) : [];
  const { castMs, stopsOnMove, offGcd, cooldownMs } = ability;

  return (
    <div className="ability-tooltip">
      <div className="tooltip-head">
        {look && (
          <span className={`tooltip-icon tone-${look.tone}`}>
            <AbilityIcon icon={look.icon} />
          </span>
        )}
        <strong>{ability.name}</strong>
        {layered && !shift && <span className="tooltip-more">Hold Shift for details</span>}
      </div>
      <div className="tooltip-traits">
        <span>Target: {TARGETS[ability.target]}</span>
        <span>{castText(ability)}</span>
        {castMs > 0 && stopsOnMove !== false && <span>Moving stops it</span>}
        {offGcd && <span className="tooltip-free">Off the GCD</span>}
      </div>
      {ability.description && <p>{ability.description}</p>}
      {rows.length > 0 && (
        <dl>
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt>{label}:</dt> <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {!layered && ability.tip && <p className="tooltip-tip">{ability.tip}</p>}
      {/* Shown even with nothing under it, so that Shift is seen to have worked. */}
      {shift && <hr className="tooltip-divider" />}
      {guide.length > 0 && (
        <div>
          <span className="tooltip-section">Effect on next spell</span>
          <dl aria-label="Effect on next spell">
            {guide.map(({ next, gains }) => (
              <div key={next}>
                <dt>{next}:</dt> <dd>{gains}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
      {layered && shift && ability.tip && <p className="tooltip-tip">{ability.tip}</p>}
      <div className="tooltip-foot">
        <span>{cooldownMs === 0 ? 'No cooldown' : `Cooldown: ${seconds(cooldownMs)}`}</span>
        <span>{costLine(ability.cost)}</span>
      </div>
    </div>
  );
}

/** Just enough to choose by: what it does, and what it takes. */
export function AbilityHint({ ability }: { ability: Ability }) {
  const { cooldownMs } = ability;
  const takes = [costText(ability.cost), castText(ability)];
  if (cooldownMs > 0) {
    takes.push(`${seconds(cooldownMs)} cooldown`);
  }
  return (
    <div className="ability-hint">
      {ability.description && <span>{ability.description}</span>}
      <span className="hint-takes">{takes.join(' · ')}</span>
    </div>
  );
}
