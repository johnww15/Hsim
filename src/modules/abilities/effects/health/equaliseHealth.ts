import { z } from 'zod';
import { moveHealth } from '../../../combat';
import { isAlive, type Unit } from '../../../entities';
import { defineEffect } from '../effect';

/** Differences smaller than this are not worth a cast. */
const LEAST = 1;

/** How far each unit is from the same share of health as the rest. Above zero has spare. */
function spare(team: Unit[]): { id: string; amount: number }[] {
  const total = (of: (unit: Unit) => number) => team.reduce((sum, unit) => sum + of(unit), 0);
  const level = total((unit) => unit.health) / total((unit) => unit.maxHealth);
  return team.map((unit) => ({ id: unit.id, amount: unit.health - unit.maxHealth * level }));
}

/** Shares out the team's health so all have the same share of their own. */
export const equaliseHealthEffect = defineEffect({
  schema: z.strictObject({ type: z.literal('equaliseHealth') }),
  once: true,
  refusal: ({ team }) =>
    spare(team).some(({ amount }) => amount >= LEAST) ? null : 'nothingToBalance',
  apply(context, _effect, { effectId, sourceId }) {
    const { units } = context.state;
    const team = units[sourceId]!.team;
    const shares = spare(
      Object.values(units).filter((unit) => unit.team === team && isAlive(unit)),
    );
    const takers = shares.filter(({ amount }) => amount < 0);
    for (const from of shares.filter(({ amount }) => amount > 0)) {
      for (const taker of takers) {
        const moved = Math.min(from.amount, -taker.amount);
        if (moved <= 0) {
          continue;
        }
        const ids = { sourceId, fromId: from.id, targetId: taker.id, effectId };
        moveHealth(context, ids, moved);
        from.amount -= moved;
        taker.amount += moved;
      }
    }
  },
  describe: () => 'Shares health out so everyone has the same share of their own',
});
