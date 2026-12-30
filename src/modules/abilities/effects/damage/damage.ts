import { z } from 'zod';
import { damage } from '../../../combat';
import { amount, defineEffect } from '../effect';

export const damageEffect = defineEffect({
  schema: z.strictObject({ type: z.literal('damage'), amount }),
  apply: (context, effect, { effectId, sourceId, targetId }) =>
    damage(context, sourceId, targetId, effect.amount, effectId),
  stats: (effect, toParty) => [[toParty ? 'Damage per ally' : 'Damage', `${effect.amount}`]],
});
