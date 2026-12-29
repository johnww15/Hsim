import { loseHealth } from '../resolve';
import type { ResourceDefinition } from './resource';

/** Paid at once from the caster's health. It cannot be their last. */
export const health: ResourceDefinition = {
  name: 'Health',
  isShort: (unit, cost) => unit.health <= cost,
  pay: (context, unit, cost, abilityId) => loseHealth(context, unit.id, cost, abilityId),
};
