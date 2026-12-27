import type { Ability } from '../../abilities';

interface AbilityButtonProps {
  ability: Ability;
  hotkey: string;
  /** How much of the global cooldown is left, from 1 to 0. */
  cooldown: number;
  affordable: boolean;
  onUse: () => void;
}

export function AbilityButton(props: AbilityButtonProps) {
  const { ability, hotkey, cooldown, affordable, onUse } = props;

  return (
    <button type="button" className="ability" onClick={onUse}>
      <span className="ability-cooldown" style={{ height: `${cooldown * 100}%` }} />
      <span className="ability-key">{hotkey}</span>
      <span>{ability.name}</span>
      <span className="ability-cost">
        {affordable ? `${ability.manaCost} mana` : 'No mana'}
      </span>
    </button>
  );
}
