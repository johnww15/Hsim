import type { Ability } from '../../abilities';

const seconds = (ms: number) => `${ms / 1000} s`;

/** The numbers come from the definition, so edited settings show correctly. */
function statsOf(ability: Ability): string {
  const each = ability.target === 'party' ? ' to each party member' : '';
  const effects = ability.effects.map((effect) => {
    if (effect.type === 'heal') return `Heals ${effect.amount}${each && ' each party member'}`;
    if (effect.type === 'damage') return `Deals ${effect.amount} damage${each}`;
    if (effect.type === 'healOverTime') {
      const timing = `every ${seconds(effect.everyMs)} for ${seconds(effect.durationMs)}`;
      return `Heals ${effect.amount}${each && ' each party member'} ${timing}`;
    }
    return `Absorbs ${effect.amount}${each} for ${seconds(effect.durationMs)}`;
  });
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
