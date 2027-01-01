import { z } from 'zod';
import { applyEffect, resourceOf, restorableIds } from '@/rules/combat';
import { amount, defineEffect, seconds, type Stat } from '@/rules/casting/abilityEffects/effect';

export const shieldEffect = defineEffect({
  schema: z.strictObject({
    type: z.literal('shield'),
    amount,
    durationMs: z.int().positive(),
    /** Given back to the caster if damage uses the whole shield up. */
    refund: z.strictObject({ resource: z.enum(restorableIds), amount }).optional(),
  }),
  apply(context, effect, { effectId, sourceId, targetId }) {
    const { durationMs, refund } = effect;
    const setup = { id: effectId, kind: 'shield' as const, sourceId, durationMs };
    applyEffect(context, targetId, { ...setup, amount: effect.amount, refund });
  },
  stats: (effect, toGroup) => {
    const rows: Stat[] = [
      [toGroup ? 'Absorbs per ally' : 'Absorbs', `${effect.amount}`],
      ['Duration', seconds(effect.durationMs)],
    ];
    if (effect.refund) {
      const { resource, amount: given } = effect.refund;
      rows.push([resourceOf(resource).restoreLabel!, `${given}`]);
    }
    return rows;
  },
});
