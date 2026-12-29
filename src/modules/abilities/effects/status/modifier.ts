import { z } from 'zod';
import { applyEffect, isHarmful, MODIFIABLE_STATS, type ModifiableStat } from '../../../combat';
import { defineEffect, seconds } from '../effect';

const WORDS: Record<ModifiableStat, string> = {
  damageDealt: 'damage dealt',
  damageTaken: 'damage taken',
  healingReceived: 'healing received',
};

/** A buff or debuff: for a while, one of the numbers is multiplied. */
export const modifierEffect = defineEffect({
  schema: z.strictObject({
    type: z.literal('modifier'),
    stat: z.enum(MODIFIABLE_STATS),
    /** 1.2 raises it by a fifth, 0.5 halves it. */
    multiplier: z.number().positive(),
    durationMs: z.int().positive(),
    dispellable: z.boolean().optional(),
  }),
  apply(context, effect, { effectId, sourceId, targetId }) {
    const { stat, multiplier, durationMs, dispellable } = effect;
    const kind = isHarmful({ stat, multiplier }) ? 'debuff' : 'buff';
    const setup = { id: effectId, kind, sourceId, durationMs, dispellable, amount: 0 } as const;
    applyEffect(context, targetId, { ...setup, modifier: { stat, multiplier } });
  },
  describe: (effect, toParty) => {
    const change = Math.round((effect.multiplier - 1) * 100);
    const who = toParty ? ' for each party member' : '';
    return `${change > 0 ? '+' : ''}${change}% ${WORDS[effect.stat]}${who} for ${seconds(effect.durationMs)}`;
  },
});
