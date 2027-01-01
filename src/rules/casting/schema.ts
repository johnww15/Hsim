import { z } from 'zod';
import { costSchema } from '@/rules/combat';
import { WEAVES } from '@/rules/units';
import { effectSchema, leftBy } from './abilityEffects';

/** What an ability or an attack does. */
export const effectListSchema = z
  .array(effectSchema)
  .min(1)
  .superRefine((effects, context) => {
    // A second of the same type would replace the first as soon as it landed.
    const lasting = new Set<string>();
    effects.forEach((effect, i) => {
      if (!('durationMs' in effect)) {
        return;
      }
      const kind = leftBy(effect);
      const key = 'stat' in effect ? `${kind}:${effect.stat}` : kind;
      if (lasting.has(key)) {
        const message = `There can be only one ${kind} effect`;
        context.addIssue({ code: 'custom', message, path: [i, 'type'] });
      }
      lasting.add(key);
    });
  });

export const abilitySchema = z
  .strictObject({
    id: z.string().min(1),
    name: z.string().min(1),
    /**
     * What it does. Numbers are added by the screen, so they stay correct.
     *
     * Use these words, so every tooltip reads alike:
     * - "group" for everyone on your side, however many there are
     * - "reduce" strain, not "ease" or "remove"
     * - "consume" heals over time when the ability takes them away
     * - "heal over time", written in full
     * - "instantly", not "immediately"
     * - "additional targets" for those reached beyond the first
     * - "allies who are hurt" when full health allies are left out
     * - "redistributed equally" for health shared out, which "adds no healing"
     * - "channelling" for a cast that lands as it goes
     */
    description: z.string().optional(),
    /** When to use it, in one sentence about its purpose. */
    tip: z.string().optional(),
    /**
     * 'self' is the caster, and 'group' every living member of their team,
     * however many that is (see Team).
     * Neither needs a target.
     */
    target: z.enum(['ally', 'enemy', 'self', 'group']),
    /** By resource. It is paid as the cast lands. */
    cost: costSchema.default({}),
    /**
     * For a spell that weaves. It uses up the held weave as it lands, or as its
     * channel starts, and leaves its own. Left out, it does neither.
     */
    weave: z
      .strictObject({
        leaves: z.enum(WEAVES).optional(),
        /** Held weaves it uses up without gaining from. */
        ignores: z.array(z.enum(WEAVES)).default([]),
      })
      .optional(),
    /** A heal over time on one ally also reaches this many who do not have it. */
    extraTargets: z.int().positive().optional(),
    /** Zero means instant. */
    castMs: z.int().nonnegative(),
    /** The ability's own cooldown, apart from the global one. Zero means none. */
    cooldownMs: z.int().nonnegative(),
    effects: effectListSchema,
    /** Lands its effects every tick while being cast, instead of once at the end. */
    channel: z.strictObject({ tickMs: z.int().positive() }).optional(),
    /**
     * Moving interrupts a cast that takes time. Set to false for one that can be
     * cast on the move. Separate from being channelled.
     */
    stopsOnMove: z.boolean().optional(),
    /** Neither waits for the shared cooldown nor starts it. */
    offGcd: z.boolean().optional(),
  })
  .refine(
    ({ extraTargets, target, effects }) =>
      !extraTargets || (target === 'ally' && effects.some(({ type }) => type === 'healOverTime')),
    { message: 'Only a heal over time on one ally can reach more', path: ['extraTargets'] },
  )
  .refine(({ offGcd, castMs }) => !offGcd || castMs === 0, {
    message: 'Only an instant ability can be off the shared cooldown',
    path: ['offGcd'],
  })
  .refine(({ channel, castMs }) => !channel || (castMs > 0 && castMs % channel.tickMs === 0), {
    message: 'A channel must last a whole number of ticks',
    path: ['channel', 'tickMs'],
  });

export type Ability = z.infer<typeof abilitySchema>;
