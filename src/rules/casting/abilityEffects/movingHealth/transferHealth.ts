import { z } from 'zod';
import { moveHealth } from '@/rules/combat';
import type { Unit } from '@/rules/units';
import { amount, defineEffect } from '@/rules/casting/abilityEffects/effect';

const share = (unit: Unit) => unit.health / unit.maxHealth;

/** The ally with the largest share of their health, if better off than the target. */
const giver = (team: Unit[], target: Unit) =>
  team
    .filter((unit) => unit.id !== target.id && share(unit) > share(target))
    .sort((one, other) => share(other) - share(one))[0];

export const transferHealthEffect = defineEffect({
  schema: z.strictObject({ type: z.literal('transferHealth'), amount }),
  refusal: ({ aimed, team }) =>
    aimed.some((target) => giver(team, target)) ? null : 'nobodyHealthier',
  apply(context, effect, { effectId, sourceId, targetId }) {
    const { units } = context.state;
    const target = units[targetId]!;
    const team = Object.values(units).filter(
      (unit) => unit.team === target.team && unit.health > 0,
    );
    const from = giver(team, target);
    if (from) {
      moveHealth(context, { sourceId, fromId: from.id, targetId, effectId }, effect.amount);
    }
  },
  stats: (effect) => [['Health moved', `${effect.amount}`]],
});
