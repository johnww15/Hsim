import { z } from 'zod';
import { dispel } from '../../../combat';
import { defineEffect } from '../effect';

export const dispelEffect = defineEffect({
  schema: z.strictObject({ type: z.literal('dispel') }),
  apply: (context, _effect, { targetId }) => dispel(context, targetId),
  stats: () => [],
});
