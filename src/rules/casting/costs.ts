import { payCost, type CombatState } from '@/rules/combat';
import type { Unit } from '@/rules/units';
import type { Context } from '@/rules/clock';
import type { Ability } from './schema';

/** Takes what an ability costs and starts its own cooldown. */
export function pay(context: Context<CombatState>, source: Unit, ability: Ability): void {
  const { id: abilityId, cost } = ability;
  const paid = { sourceId: source.id, abilityId, cost };
  context.state.events.push({ type: 'abilityPaid', time: context.now, ...paid });
  payCost(context, source, cost, abilityId);
  if (ability.cooldownMs > 0) {
    source.cooldowns[abilityId] = context.now + ability.cooldownMs;
  }
}
