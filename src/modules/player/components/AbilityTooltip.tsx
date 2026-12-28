import { describeEffect, seconds, type Ability } from '../../abilities';

/** The numbers come from the definition, so edited settings show correctly. */
function statsOf(ability: Ability): string {
  const toParty = ability.target === 'party';
  const effects = ability.effects.map((effect) => describeEffect(effect, toParty));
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
