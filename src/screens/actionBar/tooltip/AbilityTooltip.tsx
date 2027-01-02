import { memo } from 'react';
import { useShiftHeld } from '@/browser/controls';
import {
  detailGuide,
  seconds,
  statsOf,
  WEAVE_SHORT,
  weaveGuide,
  type Ability,
  type Stat,
} from '@/rules/casting';
import { HEALER_CLASSES, type Look } from '@/content';
import { AbilityIcon } from '@/screens/shared/icons/AbilityIcon';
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

/** Only one class has strain, so its rate is the one any strain spell is paid at. */
const STRAIN_DRAIN = HEALER_CLASSES.find((each) => each.resources?.strain)?.resources?.strain
  ?.drain;

interface AbilityTooltipProps {
  ability: Ability;
  look: Look | undefined;
  /** The class's abilities, as what one does can depend on the one before. */
  abilities: Ability[];
  /** How many the fight's spells on the whole group reach. */
  groupSize: number;
}

/**
 * Laid out in the same order for every ability, so the eye knows where to look. Memoised, as it
 * is kept drawn while hidden and its button redraws on every frame of a cooldown.
 */
export const AbilityTooltip = memo(function AbilityTooltip(props: AbilityTooltipProps) {
  const { ability, look, abilities, groupSize } = props;
  const shift = useShiftHeld();
  // A class that weaves says what its weaves do; the others answer a question of their own.
  const weaves = abilities.some((each) => each.weave?.leaves);
  const rows = rowsOf(ability);
  const guide = weaves && shift ? weaveGuide(ability, abilities) : [];
  const setting = { groupSize, strainDrain: STRAIN_DRAIN };
  const detail = !weaves && shift ? detailGuide(ability, abilities, setting) : null;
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
        {!shift && <span className="tooltip-more">Hold Shift for details</span>}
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
      {detail && 'explanation' in detail && <p>{detail.explanation}</p>}
      {detail && 'rows' in detail && (
        <div>
          <span className="tooltip-section">{detail.title}</span>
          <dl aria-label={detail.title}>
            {detail.rows.map(([label, value]) => (
              <div key={label}>
                <dt>{label}:</dt> <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
      {shift && ability.tip && <p className="tooltip-tip">{ability.tip}</p>}
      <div className="tooltip-foot">
        <span>{cooldownMs === 0 ? 'No cooldown' : `Cooldown: ${seconds(cooldownMs)}`}</span>
        <span>{costLine(ability.cost)}</span>
      </div>
    </div>
  );
});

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
