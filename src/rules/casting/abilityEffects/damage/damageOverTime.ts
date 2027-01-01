import { z } from 'zod';
import { applyEffect, damage } from '@/rules/combat';
import { amount, defineEffect, seconds } from '@/rules/casting/abilityEffects/effect';

export const damageOverTimeEffect = defineEffect({
  schema: z
    .strictObject({
      type: z.literal('damageOverTime'),
      /** Dealt by each tick. */
      amount,
      everyMs: z.int().positive(),
      durationMs: z.int().positive(),
      dispellable: z.boolean().optional(),
    })
    .refine((effect) => effect.durationMs % effect.everyMs === 0, {
      message: 'durationMs must be a whole number of ticks',
      path: ['durationMs'],
    }),
  apply(context, effect, { effectId, sourceId, targetId }) {
    const { everyMs, durationMs } = effect;
    applyEffect(context, targetId, {
      id: effectId,
      kind: 'damageOverTime',
      sourceId,
      amount: effect.amount * (durationMs / everyMs),
      durationMs,
      dispellable: effect.dispellable,
      ticks: { everyMs, run: (tick) => damage(context, sourceId, targetId, tick, effectId) },
    });
  },
  stats: (effect, toGroup) => [
    [toGroup ? 'Damage per ally' : 'Damage', `${effect.amount} every ${seconds(effect.everyMs)}`],
    ['Duration', seconds(effect.durationMs)],
  ],
});
