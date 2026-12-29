import { z } from 'zod';
import { effectSchema } from '../effects';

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
      const key = 'stat' in effect ? `${effect.type}:${effect.stat}` : effect.type;
      if (lasting.has(key)) {
        const message = `There can be only one ${effect.type} effect`;
        context.addIssue({ code: 'custom', message, path: [i, 'type'] });
      }
      lasting.add(key);
    });
  });

export const abilitySchema = z
  .strictObject({
    id: z.string().min(1),
    name: z.string().min(1),
    /** When to use it. Numbers are added by the screen, so they stay correct. */
    description: z.string().optional(),
    /** 'party' covers every living member of the caster's team, so needs no target. */
    target: z.enum(['ally', 'enemy', 'party']),
    manaCost: z.int().nonnegative(),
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
  })
  .refine(({ channel, castMs }) => !channel || (castMs > 0 && castMs % channel.tickMs === 0), {
    message: 'A channel must last a whole number of ticks',
    path: ['channel', 'tickMs'],
  });

export type Ability = z.infer<typeof abilitySchema>;
