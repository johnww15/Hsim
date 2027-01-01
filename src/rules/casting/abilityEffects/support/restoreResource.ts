import { z } from 'zod';
import { needsSettings, resourceOf, restorableIds } from '@/rules/combat';
import { amount, defineEffect, type Stat } from '@/rules/casting/abilityEffects/effect';

/**
 * Gives the caster some of a resource back, or eases some of it: a set
 * amount, or a share of what they hold now.
 */
export const restoreResourceEffect = defineEffect({
  schema: z
    .strictObject({
      type: z.literal('restoreResource'),
      resource: z.enum(restorableIds),
      amount: amount.optional(),
      share: z.number().positive().max(1).optional(),
      /** The least a share comes to, if that much is held. */
      atLeast: amount.optional(),
    })
    .refine((effect) => (effect.amount === undefined) !== (effect.share === undefined), {
      message: 'Give either an amount or a share',
      path: ['amount'],
    })
    .refine((effect) => effect.atLeast === undefined || effect.share !== undefined, {
      message: 'Only a share can have a least amount',
      path: ['atLeast'],
    })
    .refine((effect) => effect.share === undefined || needsSettings(effect.resource), {
      message: 'A share needs a resource that is held',
      path: ['share'],
    }),
  // Once for the cast, and on the caster whoever it was aimed at.
  once: true,
  apply(context, effect, { effectId, sourceId }) {
    const source = context.state.units[sourceId]!;
    let given = effect.amount;
    if (given === undefined) {
      // Rounded up, so a share of a little strain still comes to something.
      const share = Math.ceil(source.resources[effect.resource]!.amount * effect.share!);
      given = Math.max(share, effect.atLeast ?? 0);
    }
    resourceOf(effect.resource).restore!(context, source, given, effectId);
  },
  stats: (effect) => {
    const howMuch = effect.amount === undefined ? `${effect.share! * 100}%` : `${effect.amount}`;
    const rows: Stat[] = [[resourceOf(effect.resource).restoreLabel!, howMuch]];
    if (effect.atLeast !== undefined) {
      rows.push(['Min reduction', `${effect.atLeast}`]);
    }
    return rows;
  },
});
