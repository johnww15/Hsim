import { z } from 'zod';
import { applyEffect } from '@/rules/combat';
import { defineEffect } from '@/rules/casting/abilityEffects/effect';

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
  stats: (effect) => [['Additional targets', `+${effect.extraTargets}`]],
});
