import { describeEffect, seconds, type Ability } from '../../../abilities';

/** The numbers come from the definition, so edited settings show correctly. */
import { costText } from './costText';

function statsOf(ability: Ability): string {
  const toParty = ability.target === 'party';
  const effects = ability.effects.map((effect) => describeEffect(effect, toParty));
  const { castMs, channel, stopsOnMove, offGcd } = ability;
  const cast =
    castMs === 0
      ? 'Instant'
      : channel
        ? `${seconds(castMs)} channel, every ${seconds(channel.tickMs)}`
        : `${seconds(castMs)} cast`;
  const moving = castMs > 0 && stopsOnMove !== false ? ['stops if you move'] : [];
  const shared = offGcd ? ['no shared wait'] : [];
  const cooldown = ability.cooldownMs === 0 ? [] : [`${seconds(ability.cooldownMs)} cooldown`];

  return [...effects, costText(ability.cost), cast, ...cooldown, ...shared, ...moving].join(' · ');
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
