import { applyEffect, heal, type CombatState } from '../../../combat';
import type { StatusEffect } from '../../../entities';
import type { Context } from '../../../simulation';
import type { EffectTarget } from '../effect';

/** Healing over time to put on one unit: one amount for each tick, in turn. */
interface HealingOverTime {
  amounts: readonly number[];
  everyMs: number;
  durationMs: number;
  /** Whether the first tick lands as the effect does. */
  onCast: boolean;
}

export function applyHealing(
  context: Context<CombatState>,
  { effectId, sourceId, targetId }: EffectTarget,
  { amounts, everyMs, durationMs, onCast }: HealingOverTime,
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
      run: (tick) => heal(context, sourceId, targetId, tick, effectId),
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
