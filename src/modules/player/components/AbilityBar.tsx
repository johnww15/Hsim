import type { Ability } from '../../abilities';
import type { Unit } from '../../entities';
import { AbilityButton } from './AbilityButton';

interface AbilityBarProps {
  abilities: Ability[];
  hotkey: (abilityId: string) => string;
  caster: Unit;
  now: number;
  gcdMs: number;
  inProgress: boolean;
  onUse: (abilityId: string) => void;
}

export function AbilityBar(props: AbilityBarProps) {
  const { abilities, hotkey, caster, now, gcdMs, inProgress, onUse } = props;
  const gcdLeft = Math.max(0, caster.gcdEndsAt - now);

  return (
    <div className="abilities">
      {abilities.map((ability) => {
        const cooldownMs = inProgress ? Math.max(0, (caster.cooldowns[ability.id] ?? 0) - now) : 0;
        // Show whichever wait ends last.
        const waiting =
          cooldownMs > gcdLeft ? cooldownMs / ability.cooldownMs : gcdLeft / (gcdMs || 1);
        return (
          <AbilityButton
            key={ability.id}
            ability={ability}
            hotkey={hotkey(ability.id)}
            waiting={inProgress ? waiting : 0}
            cooldownMs={cooldownMs}
            affordable={caster.mana >= ability.manaCost}
            queued={inProgress && caster.queued?.abilityId === ability.id}
            onUse={() => onUse(ability.id)}
          />
        );
      })}
    </div>
  );
}
