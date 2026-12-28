import type { Ability } from '../../abilities';

const seconds = (ms: number) => `${ms / 1000} s`;

/** The numbers come from the definition, so edited settings show correctly. */
function statsOf(ability: Ability): string {
  const each = ability.target === 'party' ? ' to each party member' : '';
  const effects = ability.effects.map((effect) =>
    effect.type === 'heal'
      ? `Heals ${effect.amount}${each && ' each party member'}`
      : `Deals ${effect.amount} damage${each}`,
  );
  const cast = ability.castMs === 0 ? 'Instant' : `${seconds(ability.castMs)} cast`;
  const cooldown = ability.cooldownMs === 0 ? [] : [`${seconds(ability.cooldownMs)} cooldown`];

  return [...effects, `${ability.manaCost} mana`, cast, ...cooldown].join(' · ');
}

export function AbilityTooltip({ ability }: { ability: Ability }) {
  return (
    <div className="ability-tooltip">
      <strong>{ability.name}</strong>
      <span>{statsOf(ability)}</span>
      {ability.description && <span>{ability.description}</span>}
    </div>
  );
}
