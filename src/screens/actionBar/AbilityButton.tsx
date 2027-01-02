import { Tooltip } from '@fluentui/react-components';
import { memo, type CSSProperties, type ReactElement } from 'react';
import type { Ability } from '@/rules/casting';
import type { Look } from '@/content';
import { AbilityIcon } from '@/screens/shared/icons/AbilityIcon';
import { AbilityTooltip } from './tooltip/AbilityTooltip';
import { costText } from './tooltip/costText';

interface AbilityButtonProps {
  ability: Ability;
  look: Look | undefined;
  abilities: Ability[];
  groupSize: number;
  hotkey: string;
  /** How much of the current wait is left, from 1 to 0. */
  waiting: number;
  /** Time left on the ability's own cooldown. */
  cooldownMs: number;
  affordable: boolean;
  queued: boolean;
  /** A change flashes the button. */
  presses: number;
  slot: number;
  onUse?: (slot: number) => void;
  /** Wraps the button, to open a menu from it. */
  wrap?: (button: ReactElement) => ReactElement;
}

/** Memoised, so a button with nothing to count down is left alone from frame to frame. */
export const AbilityButton = memo(function AbilityButton(props: AbilityButtonProps) {
  const {
    ability,
    look,
    abilities,
    groupSize,
    hotkey,
    waiting,
    cooldownMs,
    affordable,
    queued,
    presses,
    slot,
    onUse,
    wrap,
  } = props;
  const coolingDown = cooldownMs > 0;
  const secondsLeft = Math.ceil(cooldownMs / 1000);
  // The cost stays in view, so the player can see what to wait for.
  const cost = queued ? 'Queued' : costText(ability.cost);
  const short = !affordable && !queued;

  let state = short ? `${cost}, not enough` : cost;
  if (coolingDown) {
    state = `${secondsLeft}s`;
  }

  const button = (
    <Tooltip
      content={{
        className: 'ability-tooltip-box',
        children: (
          <AbilityTooltip
            ability={ability}
            look={look}
            abilities={abilities}
            groupSize={groupSize}
          />
        ),
      }}
      relationship="description"
    >
      <button
        type="button"
        className={[
          'ability',
          ability.offGcd && 'ability-free',
          waiting > 0 && 'ability-waiting',
          coolingDown && 'ability-cooling',
        ]
          .filter(Boolean)
          .join(' ')}
        aria-label={`${ability.name}, key ${hotkey}, ${state}`}
        onClick={onUse && (() => onUse(slot))}
      >
        {/* Only while there is a wait, as the mask can leave a hairline when there is none. */}
        {waiting > 0 && (
          <span
            className="ability-cooldown"
            style={{ '--elapsed': `${(1 - waiting) * 100}%` } as CSSProperties}
          />
        )}
        <span className="ability-key">{hotkey}</span>
        {look && (
          <span className={`ability-tile tone-${look.tone}`}>
            <AbilityIcon icon={look.icon} />
          </span>
        )}
        <span className="ability-name">{ability.name}</span>
        <span className={short ? 'ability-cost ability-cost-short' : 'ability-cost'}>{cost}</span>
        {coolingDown && <span className="ability-countdown">{secondsLeft}</span>}
        {/* A new one for each press, so the animation starts again. */}
        {presses > 0 && (
          <span
            key={presses}
            className="ability-press"
          />
        )}
      </button>
    </Tooltip>
  );
  return wrap ? wrap(button) : button;
});
