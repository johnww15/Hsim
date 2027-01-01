import { z } from 'zod';
import { amount, defineEffect, seconds } from '@/rules/casting/abilityEffects/effect';
import { applyHealing, WHOLE_TICKS, wholeTicks } from './overTime';

const tickCount = (effect: { durationMs: number; everyMs: number; onCast: boolean }) =>
  effect.durationMs / effect.everyMs + (effect.onCast ? 1 : 0);

export const healOverTimeEffect = defineEffect({
  schema: z
    .strictObject({
      type: z.literal('healOverTime'),
      /** Healed by each tick: the same every time, or one number for each in turn. */
      amount: z.union([amount, z.array(amount)]),
      /** A second apart unless an ability says otherwise. */
      everyMs: z.int().positive().default(1000),
      durationMs: z.int().positive(),
      /**
       * Heals once as it lands too, so there is one tick more than the
       * intervals. Every heal over time does, unless an ability says otherwise.
       */
      onCast: z.boolean().default(true),
    })
    .refine(wholeTicks, WHOLE_TICKS)
    .refine(
      (effect) => !Array.isArray(effect.amount) || effect.amount.length === tickCount(effect),
      { message: 'There must be one amount for each tick', path: ['amount'] },
    ),
  apply(context, effect, target) {
    const { scale = 1, spareShare } = target.boost ?? {};
    const base = Array.isArray(effect.amount)
      ? effect.amount
      : Array<number>(tickCount(effect)).fill(effect.amount);
    applyHealing(context, target, {
      ...effect,
      amounts: base.map((part) => Math.round(part * scale)),
      spareShare,
    });
  },
  stats: (effect, toGroup) => {
    const { amount: each } = effect;
    const amounts = Array.isArray(each) ? each : Array<number>(tickCount(effect)).fill(each);
    // Too many numbers to list, so where they start and end.
    const tick = Array.isArray(each) ? `${each[0]} → ${each.at(-1)}` : `${each}`;
    const total = amounts.reduce((sum, part) => sum + part, 0);
    return [
      [toGroup ? 'Heal per ally' : 'Heal', `${tick} every ${seconds(effect.everyMs)}`],
      ['Duration', seconds(effect.durationMs)],
      ['Total', `${total}`],
    ];
  },
});
