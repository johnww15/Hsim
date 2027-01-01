import { z } from 'zod';
import { amount, defineEffect, inParts } from '@/rules/casting/abilityEffects/effect';
import { applyHealing } from './overTime';
import { healSparing } from './sparing';

export const healEffect = defineEffect({
  schema: z.strictObject({ type: z.literal('heal'), amount }),
  apply(context, effect, target) {
    const { scale = 1, overTime, spareShare } = target.boost ?? {};
    const healed = Math.round(effect.amount * scale);
    if (!overTime) {
      healSparing(context, target, healed, spareShare);
      return;
    }
    const { durationMs, share } = overTime;
    const amounts = inParts(Math.round(healed * share), durationMs / 1000 + 1);
    applyHealing(context, target, {
      amounts,
      everyMs: 1000,
      durationMs,
      onCast: true,
      spareShare,
    });
  },
  stats: (effect, toGroup) => [[toGroup ? 'Heal per ally' : 'Heal', `${effect.amount}`]],
});
