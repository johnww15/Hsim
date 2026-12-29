export { isHarmful, MODIFIABLE_STATS } from './effects/modifiers';
export { applyEffect, consumeHealing, dispel, takeSpread } from './effects/statusEffects';
export { RESOURCE_IDS } from './resources/ids';
export {
  costSchema,
  costsOf,
  needsSettings,
  payCost,
  resourceOf,
  resourceSettingsSchema,
  shortOf,
  startingResources,
  tickResources,
  type Cost,
  type ResourceId,
} from './resources';
export { STATUS_KINDS } from './effects/statusKinds';
export { DIRECTIONS, move, type Direction } from './movement/move';
export { damage, heal } from './resolve';
export { POOL_KINDS, REJECTION_REASONS } from './types/state';
export type { ModifiableStat } from '../entities';
export type { CombatEvent, CombatState, Pool, PoolKind, RejectionReason } from './types/state';
