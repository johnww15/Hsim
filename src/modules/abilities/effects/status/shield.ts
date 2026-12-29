import { z } from 'zod';
import { applyEffect } from '../../../combat';
import { amount, defineEffect, seconds } from '../effect';

export const shieldEffect = defineEffect({
  schema: z.strictObject({ type: z.literal('shield'), amount, durationMs: z.int().positive() }),
  apply(context, effect, { effectId, sourceId, targetId }) {
    const { durationMs } = effect;
    const setup = { id: effectId, kind: 'shield' as const, sourceId, durationMs };
    applyEffect(context, targetId, { ...setup, amount: effect.amount });
  },
  describe: (effect, toParty) =>
    `Absorbs ${effect.amount}${toParty ? ' to each party member' : ''} for ${seconds(effect.durationMs)}`,
});
