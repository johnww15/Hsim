import { z } from 'zod';
import { applyEffect } from '@/rules/combat';
import { amount, defineEffect } from '@/rules/casting/abilityEffects/effect';

/** Puts a healing absorb on a unit. It stays until healed off, and another adds to what is left. */
export const healAbsorbEffect = defineEffect({
  schema: z.strictObject({ type: z.literal('healAbsorb'), amount }),
  apply(context, effect, { effectId, sourceId, targetId }) {
    const held = context.state.units[targetId]?.effects.find(
      (other) => other.kind === 'healAbsorb' && other.id === effectId,
    );
    applyEffect(context, targetId, {
      id: effectId,
      kind: 'healAbsorb',
      sourceId,
      amount: effect.amount + (held?.remaining ?? 0),
    });
  },
  stats: (effect, toGroup) => [[toGroup ? 'Absorb per ally' : 'Absorb', `${effect.amount}`]],
});
