import { RESOURCE_IDS } from './resources/ids';
import type { Cost } from './resources';
import type { GridSize, Position, StatusKind, Unit } from '@/rules/units';

/** Stand in a soak pool; keep out of one to avoid. */
export const POOL_KINDS = ['soak', 'avoid'] as const;

export type PoolKind = (typeof POOL_KINDS)[number];

/** A marked area of the grid, waiting to land. */
export interface Pool {
  /** The mechanic that made it. */
  id: string;
  kind: PoolKind;
  squares: Position[];
  appearedAt: number;
  landsAt: number;
}

export const REJECTION_REASONS = [
  'unknownAbility',
  'casterDead',
  'alreadyCasting',
  'onGlobalCooldown',
  'onCooldown',
  'invalidTarget',
  'noHealingOverTime',
  'nobodyHurt',
  'nobodyHealthier',
  'nothingToBalance',
  'nothingToDispel',
  ...RESOURCE_IDS.map((id) => `notEnough:${id}` as const),
] as const;

export type RejectionReason = (typeof REJECTION_REASONS)[number];

type CombatEventData =
  | { type: 'castStarted'; sourceId: string; targetId: string; abilityId: string }
  | { type: 'castFinished'; sourceId: string; targetId: string; abilityId: string }
  | { type: 'castCancelled'; sourceId: string; abilityId: string }
  | { type: 'castRejected'; sourceId: string; abilityId: string; reason: RejectionReason }
  | { type: 'damage'; sourceId: string; targetId: string; effectId: string; amount: number }
  | {
      type: 'healing';
      sourceId: string;
      targetId: string;
      effectId: string;
      effective: number;
      overheal: number;
    }
  /** Healing spent on an absorb instead of health. */
  | {
      type: 'healAbsorbed';
      sourceId: string;
      targetId: string;
      /** The healing. */
      effectId: string;
      /** The absorb it was spent on. */
      absorbId: string;
      amount: number;
    }
  /** Every cast that was paid for, whatever it cost. */
  | { type: 'abilityPaid'; sourceId: string; abilityId: string; cost: Cost }
  | {
      type: 'effectApplied';
      sourceId: string;
      targetId: string;
      effectId: string;
      kind: StatusKind;
      amount: number;
    }
  | {
      type: 'effectRemoved';
      targetId: string;
      effectId: string;
      kind: StatusKind;
      reason: 'expired' | 'consumed' | 'refreshed' | 'dispelled' | 'death';
      /** Left unused, which for a shield is wasted protection. */
      remaining: number;
    }
  /** Damage a shield took instead of health. Kept apart from healing. */
  | {
      type: 'absorbed';
      sourceId: string;
      targetId: string;
      /** The shield. */
      effectId: string;
      /** What it blocked. */
      attackId: string;
      amount: number;
    }
  /** Health given up, to a cost or to strain. Shields do not stop it. */
  | { type: 'healthLost'; targetId: string; effectId: string; amount: number }
  /** Health passed from one unit to another, so none is created. */
  | {
      type: 'healthMoved';
      sourceId: string;
      fromId: string;
      targetId: string;
      effectId: string;
      amount: number;
    }
  /** A resource run up or restored. Draining and regeneration are not listed. */
  | {
      type: 'resourceChanged';
      targetId: string;
      resource: string;
      effectId: string;
      amount: number;
    }
  | { type: 'death'; targetId: string }
  | { type: 'moved'; sourceId: string; x: number; y: number }
  | { type: 'enraged' }
  /** `handled` means the player stood in a soak pool, or kept out of one to avoid. */
  | { type: 'pool'; effectId: string; kind: PoolKind; squares: Position[]; handled: boolean };

export type CombatEvent = CombatEventData & { time: number };

export interface CombatState {
  units: Record<string, Unit>;
  enraged: boolean;
  pools: Pool[];
  gridSize: GridSize;
  /** Everything that has happened, oldest first. */
  events: CombatEvent[];
  /** How many of the events anything waiting on them has already seen. */
  reacted: number;
}
