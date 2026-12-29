import { z } from 'zod';
import { applyEffect } from '../../../combat';
import { defineEffect } from '../effect';

/**
 * A buff on the caster, held until their next heal over time on a single ally,
 * which then reaches others too.
 */
export const spreadNextEffect = defineEffect({
  schema: z.strictObject({ type: z.literal('spreadNext'), extraTargets: z.int().positive() }),
  once: true,
  leaves: 'spread',
  apply(context, effect, { effectId, sourceId }) {
    applyEffect(context, sourceId, {
      id: effectId,
      kind: 'spread',
      sourceId,
      amount: effect.extraTargets,
    });
  },
  describe: (effect) =>
    `Your next heal over time on an ally also reaches ${effect.extraTargets} more who do not have it`,
});
