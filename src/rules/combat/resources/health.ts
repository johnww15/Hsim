import { heal, loseHealth } from '@/rules/combat/health/resolve';
import type { ResourceDefinition } from './resource';

/** Paid at once from the caster's health, which cannot be their last. Giving it back heals. */
export const health: ResourceDefinition = {
  name: 'Health',
  isShort: (unit, cost) => unit.health <= cost,
  pay: (context, unit, cost, abilityId) => loseHealth(context, unit.id, cost, abilityId),
  restore: (context, unit, amount, effectId) => heal(context, unit.id, unit.id, amount, effectId),
  restoreLabel: 'Self heal',
};
