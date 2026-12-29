import { z } from 'zod';
import { applyEffect, heal } from '../../combat';
import { amount, defineEffect, eachMember, seconds } from './effect';

export const healOverTimeEffect = defineEffect({
  schema: z
    .strictObject({
      type: z.literal('healOverTime'),
      /** Healed by each tick. */
      amount,
      everyMs: z.int().positive(),
      durationMs: z.int().positive(),
    })
    .refine((effect) => effect.durationMs % effect.everyMs === 0, {
      message: 'durationMs must be a whole number of ticks',
      path: ['durationMs'],
    }),
  apply(context, effect, { effectId, sourceId, targetId }) {
    const { everyMs, durationMs } = effect;
    applyEffect(context, targetId, {
      id: effectId,
      kind: 'healOverTime',
      sourceId,
      amount: effect.amount * (durationMs / everyMs),
      durationMs,
      ticks: { everyMs, run: (tick) => heal(context, sourceId, targetId, tick, effectId) },
    });
  },
  describe: (effect, toParty) =>
    `Heals ${effect.amount}${eachMember(toParty)} every ${seconds(effect.everyMs)} for ${seconds(effect.durationMs)}`,
});
