import { Tooltip } from '@fluentui/react-components';
import type { ReactElement } from 'react';
import type { Ability } from '../../../abilities';
import { AbilityTooltip } from './AbilityTooltip';

interface AbilityButtonProps {
  ability: Ability;
  hotkey: string;
  /** How much of the current wait is left, from 1 to 0. */
  waiting: number;
  /** Time left on the ability's own cooldown. */
  cooldownMs: number;
  affordable: boolean;
  queued: boolean;
  onUse?: () => void;
  /** Wraps the button, to open a menu from it. */
  wrap?: (button: ReactElement) => ReactElement;
}

export function AbilityButton(props: AbilityButtonProps) {
  const { ability, hotkey, waiting, cooldownMs, affordable, queued, onUse, wrap } = props;
  const coolingDown = cooldownMs > 0;
  const secondsLeft = Math.ceil(cooldownMs / 1000);
  // The cost stays in view, so the player can see how much mana to wait for.
  const cost = queued ? 'Queued' : `${ability.manaCost} mana`;
  const short = !affordable && !queued;

  let state = short ? `${cost}, not enough` : cost;
  if (coolingDown) {
    state = `${secondsLeft}s`;
  }

  const button = (
    <Tooltip
      content={<AbilityTooltip ability={ability} />}
      relationship="description"
    >
      <button
        type="button"
        className={`ability${coolingDown ? ' ability-cooling' : ''}`}
        aria-label={`${ability.name}, key ${hotkey}, ${state}`}
        onClick={onUse}
      >
        <span
          className="ability-cooldown"
          style={{ height: `${waiting * 100}%` }}
        />
        <span className="ability-key">{hotkey}</span>
        <span className="ability-name">{ability.name}</span>
        <span className={short ? 'ability-cost ability-cost-short' : 'ability-cost'}>{cost}</span>
        {coolingDown && <span className="ability-countdown">{secondsLeft}</span>}
      </button>
    </Tooltip>
  );
  return wrap ? wrap(button) : button;
}
