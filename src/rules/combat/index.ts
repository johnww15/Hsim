export { isHarmful, MODIFIABLE_STATS } from './statuses/modifiers';
export {
  applyEffect,
  canDispel,
  consume,
  consumeHealing,
  dispel,
  healingAbsorb,
  takeSpread,
} from './statuses/statusEffects';
export { RESOURCE_IDS } from './resources/ids';
export {
  costSchema,
  costsOf,
  needsSettings,
  payCost,
  resourceOf,
  resourceSettingsSchema,
  restorableIds,
  shortOf,
  startingResources,
  tickResources,
  type Cost,
  type ResourceId,
} from './resources';
export { STATUS_KINDS } from './statuses/statusKinds';
export { DIRECTIONS, move, type Direction } from './move';
export { STRAIN_ID } from './resources/strain';
export { damage, heal, moveHealth } from './health/resolve';
export { POOL_KINDS, REJECTION_REASONS } from './state';
export type { ModifiableStat } from '@/rules/units';
export type { CombatEvent, CombatState, Pool, RejectionReason } from './state';
