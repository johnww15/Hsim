import { z } from 'zod';
import { canDispel, dispel } from '@/rules/combat';
import { defineEffect } from '@/rules/casting/abilityEffects/effect';

export const dispelEffect = defineEffect({
  schema: z.strictObject({ type: z.literal('dispel') }),
  refusal: ({ aimed }) => (aimed.some(canDispel) ? null : 'nothingToDispel'),
  apply: (context, _effect, { targetId }) => dispel(context, targetId),
  stats: () => [],
});
