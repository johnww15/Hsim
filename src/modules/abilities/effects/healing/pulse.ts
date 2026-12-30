import { z } from 'zod';
import { heal } from '../../../combat';
import { amount, defineEffect, eachMember } from '../effect';
import { isHealingFrom } from './overTime';

/**
 * Heals once for each heal over time the caster has on a unit, leaving those
 * heals as they were.
 */
export const pulseEffect = defineEffect({
  schema: z.strictObject({ type: z.literal('pulse'), amount }),
  refusal: ({ sourceId, aimed }) =>
    aimed.some((unit) => unit.effects.some(isHealingFrom(sourceId))) ? null : 'noHealingOverTime',
  apply(context, effect, { effectId, sourceId, targetId }) {
    const held = context.state.units[targetId]!.effects.filter(isHealingFrom(sourceId));
    for (let i = 0; i < held.length; i++) {
      heal(context, sourceId, targetId, effect.amount, effectId);
    }
  },
  describe: (effect, toParty) =>
    `Heals ${effect.amount}${eachMember(toParty)} for each of your heals over time on them`,
});
