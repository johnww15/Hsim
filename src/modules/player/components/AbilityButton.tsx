import { Tooltip } from '@fluentui/react-components';
import type { Ability } from '../../abilities';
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
  onUse: () => void;
}

export function AbilityButton(props: AbilityButtonProps) {
  const { ability, hotkey, waiting, cooldownMs, affordable, queued, onUse } = props;
  const unusable = cooldownMs > 0 || !affordable;

  let detail = `${ability.manaCost} mana`;
  if (!affordable) detail = 'No mana';
  if (cooldownMs > 0) detail = `${Math.ceil(cooldownMs / 1000)}s`;
  if (queued) detail = 'Queued';

  return (
    <Tooltip content={<AbilityTooltip ability={ability} />} relationship="description">
      <button
        type="button"
        className={`ability${unusable ? ' ability-unusable' : ''}`}
        aria-label={`${ability.name}, key ${hotkey}, ${detail}`}
        onClick={onUse}
      >
        <span className="ability-cooldown" style={{ height: `${waiting * 100}%` }} />
        <span className="ability-key">{hotkey}</span>
        <span>{ability.name}</span>
        <span className="ability-cost">{detail}</span>
      </button>
    </Tooltip>
  );
}
