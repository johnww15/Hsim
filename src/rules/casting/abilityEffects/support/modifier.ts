import { z } from 'zod';
import { applyEffect, isHarmful, MODIFIABLE_STATS, type ModifiableStat } from '@/rules/combat';
import { defineEffect, seconds } from '@/rules/casting/abilityEffects/effect';

const WORDS: Record<ModifiableStat, string> = {
  damageDealt: 'damage dealt',
  damageTaken: 'damage taken',
  healingReceived: 'healing received',
};

const capitalised = (words: string) => words[0]!.toUpperCase() + words.slice(1);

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
  stats: (effect) => {
    const change = Math.round((effect.multiplier - 1) * 100);
    return [
      [capitalised(WORDS[effect.stat]), `${change > 0 ? '+' : ''}${change}%`],
      ['Duration', seconds(effect.durationMs)],
    ];
  },
});
