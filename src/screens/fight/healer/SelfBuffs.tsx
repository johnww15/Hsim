import { WEAVE_SHORT, WEAVE_TEXT } from '../../../rules/casting';
import { STATUS_KINDS } from '../../../rules/combat';
import type { ClassProfile } from '../../../content';
import type { StatusEffect, Unit } from '../../../rules/units';
import { AbilityIcon } from '../../shared/icons/AbilityIcon';

/** A few words for the screen, and the whole of it for whoever hovers. */
function wordsFor({ weave, remaining }: StatusEffect) {
  if (weave) {
    return { short: WEAVE_SHORT[weave], full: WEAVE_TEXT[weave] };
  }
  // The other buff for casting spreads a heal over time.
  return {
    short: `Next heal over time +${remaining}`,
    full: `Next heal over time also reaches ${remaining} other allies`,
  };
}

interface SelfBuffsProps {
  healer: Unit;
  looks: ClassProfile['looks'];
  abilityName: (abilityId: string) => string;
}

/** What the healer has readied for their own next spell, by the bars they watch while casting. */
export function SelfBuffs({ healer, looks, abilityName }: SelfBuffsProps) {
  const readied = healer.effects.filter((effect) => STATUS_KINDS[effect.kind].casting);
  return (
    <ul
      className="self-buffs"
      aria-label="Your buffs"
    >
      {readied.map((effect) => {
        const look = looks[effect.id];
        const { short, full } = wordsFor(effect);
        return (
          <li
            key={`${effect.id}-${effect.kind}`}
            title={`${abilityName(effect.id)}: ${full}`}
          >
            {look && (
              <span className={`self-buff-icon tone-${look.tone}`}>
                <AbilityIcon icon={look.icon} />
              </span>
            )}
            {short}
          </li>
        );
      })}
    </ul>
  );
}
