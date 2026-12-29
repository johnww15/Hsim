import { z } from 'zod';
import { consumeHealing } from '../../../combat';
import { defineEffect, inParts, seconds } from '../effect';
import { applyHealing, isHealingFrom, WHOLE_TICKS, wholeTicks } from './overTime';

/** Gathers the healing over time still to come on a target into a shorter spell of it. */
export const compressEffect = defineEffect({
  schema: z
    .strictObject({
      type: z.literal('compress'),
      everyMs: z.int().positive().default(1000),
      durationMs: z.int().positive(),
    })
    .refine(wholeTicks, WHOLE_TICKS),
  leaves: 'healOverTime',
  refusal: ({ sourceId, aimed }) =>
    aimed.some((unit) => unit.effects.some(isHealingFrom(sourceId))) ? null : 'noHealingOverTime',
  apply(context, effect, target) {
    const total = consumeHealing(context, target.targetId, target.sourceId);
    if (total === 0) {
      return;
    }
    const amounts = inParts(total, effect.durationMs / effect.everyMs + 1);
    applyHealing(context, target, { ...effect, amounts, onCast: true });
  },
  describe: (effect) =>
    `Turns your healing over time still to come into healing at once and over ${seconds(effect.durationMs)}`,
});
