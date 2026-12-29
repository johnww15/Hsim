import type { StatusKind, Unit } from '../../entities';

export const REJECTION_REASONS = [
  'unknownAbility',
  'casterDead',
  'alreadyCasting',
  'onGlobalCooldown',
  'onCooldown',
  'invalidTarget',
  'notEnoughMana',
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
  | { type: 'manaSpent'; sourceId: string; abilityId: string; amount: number }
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
  | { type: 'death'; targetId: string }
  | { type: 'moved'; sourceId: string; x: number; y: number }
  | { type: 'enraged' };

export type CombatEvent = CombatEventData & { time: number };

export interface CombatState {
  units: Record<string, Unit>;
  enraged: boolean;
  /** Everything that has happened, oldest first. */
  events: CombatEvent[];
}
