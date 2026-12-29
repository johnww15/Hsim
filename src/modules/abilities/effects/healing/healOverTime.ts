import { z } from 'zod';
import { amount, defineEffect, eachMember, seconds } from '../effect';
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
    const amounts = Array.isArray(effect.amount)
      ? effect.amount
      : Array<number>(tickCount(effect)).fill(effect.amount);
    applyHealing(context, target, { ...effect, amounts });
  },
  describe: (effect, toParty) => {
    const { amount: each, onCast } = effect;
    const every = `every ${seconds(effect.everyMs)} for ${seconds(effect.durationMs)}`;
    if (!Array.isArray(each)) {
      const first = onCast ? 'at once and ' : '';
      return `Heals ${each}${eachMember(toParty)} ${first}${every}`;
    }
    // Too many numbers to list, so where they start and end.
    const way = each.at(-1)! > each[0]! ? 'rising' : 'falling';
    return `Heals ${each[0]}${eachMember(toParty)} at once, then ${every}, ${way} to ${each.at(-1)}`;
  },
});
