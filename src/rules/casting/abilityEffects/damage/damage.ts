import { z } from 'zod';
import { damage } from '@/rules/combat';
import { amount, defineEffect } from '@/rules/casting/abilityEffects/effect';

export const damageEffect = defineEffect({
  schema: z.strictObject({ type: z.literal('damage'), amount }),
  apply: (context, effect, { effectId, sourceId, targetId }) =>
    damage(context, sourceId, targetId, effect.amount, effectId),
  stats: (effect, toGroup) => [[toGroup ? 'Damage per ally' : 'Damage', `${effect.amount}`]],
});
