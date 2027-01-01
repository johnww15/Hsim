import { z } from 'zod';
import { applyEffect } from '@/rules/combat';
import { amount, defineEffect } from '@/rules/casting/abilityEffects/effect';

export const chargeEffect = defineEffect({
  schema: z.strictObject({
    type: z.literal('charge'),
    amount,
    /** How many times it heals before it is spent. */
    jumps: z.int().positive(),
  }),
  apply(context, effect, { effectId, sourceId, targetId, boost = {} }) {
    const { scale = 1, spareShare } = boost;
    applyEffect(context, targetId, {
      id: effectId,
      kind: 'charge',
      sourceId,
      amount: effect.jumps,
      charge: {
        heal: Math.round(effect.amount * scale),
        jumps: effect.jumps,
        spareShare,
      },
    });
  },
  stats: (effect) => [
    ['Heal', `${effect.amount}`],
    ['Jumps', `${effect.jumps}`],
  ],
});
