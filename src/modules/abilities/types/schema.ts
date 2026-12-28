import { z } from 'zod';

const amount = z.int().positive();

const effectSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('damage'), amount }),
  z.strictObject({ type: z.literal('heal'), amount }),
  z.strictObject({ type: z.literal('shield'), amount, durationMs: z.int().positive() }),
  z
    .strictObject({
      type: z.literal('healOverTime'),
      /** Healed by each tick. */
      amount,
      everyMs: z.int().positive(),
      durationMs: z.int().positive(),
    })
    .refine((effect) => effect.durationMs % effect.everyMs === 0, {
      message: 'durationMs must be a whole number of ticks',
      path: ['durationMs'],
    }),
]);

export const abilitySchema = z.strictObject({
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
  effects: z.array(effectSchema).min(1),
});

export type Ability = z.infer<typeof abilitySchema>;
