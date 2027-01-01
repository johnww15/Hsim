import { z } from 'zod';
import { dispel } from '@/rules/combat';
import { defineEffect } from '@/rules/casting/abilityEffects/effect';

export const dispelEffect = defineEffect({
  schema: z.strictObject({ type: z.literal('dispel') }),
  apply: (context, _effect, { targetId }) => dispel(context, targetId),
  stats: () => [],
});
