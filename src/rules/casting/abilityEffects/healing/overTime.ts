import { applyEffect, type CombatState } from '@/rules/combat';
import type { StatusEffect } from '@/rules/units';
import type { Context } from '@/rules/clock';
import type { EffectTarget } from '@/rules/casting/abilityEffects/effect';
import { healSparing } from './sparing';

/** Healing over time to put on one unit: one amount for each tick, in turn. */
interface HealingOverTime {
  amounts: readonly number[];
  everyMs: number;
  durationMs: number;
  /** Whether the first tick lands as the effect does. */
  onCast: boolean;
  /** The share of anything spare that becomes a shield. */
  spareShare?: number;
}

export function applyHealing(
  context: Context<CombatState>,
  { effectId, sourceId, targetId }: EffectTarget,
  { amounts, everyMs, durationMs, onCast, spareShare }: HealingOverTime,
): void {
  applyEffect(context, targetId, {
    id: effectId,
    kind: 'healOverTime',
    sourceId,
    amount: amounts.reduce((total, part) => total + part, 0),
    durationMs,
    ticks: {
      everyMs,
      amounts,
      onApply: onCast,
      run: (tick) => healSparing(context, { effectId, sourceId, targetId }, tick, spareShare),
    },
  });
}

/** Whether an effect is healing over time from this caster. */
export const isHealingFrom = (sourceId: string) => (effect: StatusEffect) =>
  effect.kind === 'healOverTime' && effect.sourceId === sourceId;

/** For effects that last a whole number of ticks. */
export const wholeTicks = (effect: { durationMs: number; everyMs: number }) =>
  effect.durationMs % effect.everyMs === 0;

export const WHOLE_TICKS = {
  message: 'durationMs must be a whole number of ticks',
  path: ['durationMs'],
};
