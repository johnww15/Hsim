import { Checkbox } from '@fluentui/react-components';
import type { Ability } from '../../abilities';

interface AbilityChoiceProps {
  abilities: Ability[];
  chosen: string[];
  onChange: (abilityIds: string[]) => void;
}

/** Which abilities to take into the next round. At least one stays ticked. */
export function AbilityChoice({ abilities, chosen, onChange }: AbilityChoiceProps) {
  return (
    <fieldset className="ability-choice">
      <legend>Abilities for the next round</legend>
      {abilities.map((ability) => {
        const checked = chosen.includes(ability.id);
        return (
          <Checkbox
            key={ability.id}
            label={ability.name}
            checked={checked}
            disabled={checked && chosen.length === 1}
            onChange={() =>
              onChange(
                checked ? chosen.filter((id) => id !== ability.id) : [...chosen, ability.id],
              )
            }
          />
        );
      })}
    </fieldset>
  );
}
