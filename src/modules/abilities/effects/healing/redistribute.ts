import { z } from 'zod';
import { consumeHealing } from '../../../combat';
import { isAlive } from '../../../entities';
import { defineEffect, inParts, seconds } from '../effect';
import { applyHealing, isHealingFrom, WHOLE_TICKS, wholeTicks } from './overTime';

/**
 * Gathers all the caster's healing over time still to come, from everyone, and
 * shares it equally between those of the team who are hurt.
 */
export const redistributeEffect = defineEffect({
  schema: z
    .strictObject({
      type: z.literal('redistribute'),
      everyMs: z.int().positive().default(1000),
      durationMs: z.int().positive(),
    })
    .refine(wholeTicks, WHOLE_TICKS),
  once: true,
  leaves: 'healOverTime',
  refusal: ({ sourceId, team }) => {
    if (!team.some((unit) => unit.effects.some(isHealingFrom(sourceId)))) {
      return 'noHealingOverTime';
    }
    // Without anyone to take it, the healing stays where it is.
    return team.every((unit) => unit.health === unit.maxHealth) ? 'nobodyHurt' : null;
  },
  apply(context, effect, { effectId, sourceId }) {
    const team = context.state.units[sourceId]!.team;
    const members = Object.values(context.state.units).filter(
      (unit) => unit.team === team && isAlive(unit),
    );
    const total = members.reduce(
      (sum, unit) => sum + consumeHealing(context, unit.id, sourceId),
      0,
    );
    const hurt = members.filter((unit) => unit.health < unit.maxHealth);
    if (total === 0 || hurt.length === 0) {
      return;
    }
    const shares = inParts(total, hurt.length);
    hurt.forEach((unit, i) => {
      const amounts = inParts(shares[i]!, effect.durationMs / effect.everyMs + 1);
      const target = { effectId, sourceId, targetId: unit.id };
      applyHealing(context, target, { ...effect, amounts, onCast: true });
    });
  },
  describe: (effect) =>
    `Shares all your healing over time still to come between those hurt, at once and over ${seconds(effect.durationMs)}`,
});
