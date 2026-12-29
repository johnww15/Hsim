import { z } from 'zod';
import { resourceOf, restorableIds } from '../../../combat';
import { amount, defineEffect } from '../effect';

/** Gives the caster some of a resource back, or pays some of it off. */
export const restoreResourceEffect = defineEffect({
  schema: z.strictObject({
    type: z.literal('restoreResource'),
    resource: z.enum(restorableIds),
    amount,
  }),
  // Once for the cast, and on the caster whoever it was aimed at.
  once: true,
  apply(context, effect, { effectId, sourceId }) {
    const source = context.state.units[sourceId]!;
    resourceOf(effect.resource).restore!(context, source, effect.amount, effectId);
  },
  describe: (effect) => resourceOf(effect.resource).describeRestore!(effect.amount),
});
