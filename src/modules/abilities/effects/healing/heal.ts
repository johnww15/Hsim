import { z } from 'zod';
import { heal } from '../../../combat';
import { amount, defineEffect } from '../effect';

export const healEffect = defineEffect({
  schema: z.strictObject({ type: z.literal('heal'), amount }),
  apply: (context, effect, { effectId, sourceId, targetId }) =>
    heal(context, sourceId, targetId, effect.amount, effectId),
  stats: (effect, toParty) => [[toParty ? 'Heal per ally' : 'Heal', `${effect.amount}`]],
});
