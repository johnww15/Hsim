import { z } from 'zod';
import { DIRECTIONS, REJECTION_REASONS, type CombatEvent } from '../../combat';
import { encounterSchema } from '../definitions/schema';

const actionSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('cast'), abilityId: z.string(), targetId: z.string() }),
  z.strictObject({ type: z.literal('move'), direction: z.enum(DIRECTIONS) }),
]);

const refusalSchema = z.strictObject({
  time: z.int().nonnegative(),
  abilityId: z.string(),
  reason: z.enum(REJECTION_REASONS),
});

/** A finished fight with everything needed to run it again. */
export const attemptSchema = z.strictObject({
  /** 3 since steady attacks are marked as such; older saves are not loaded. */
  version: z.literal(3),
  seed: z.int(),
  encounter: encounterSchema,
  actions: z.array(z.strictObject({ time: z.int().nonnegative(), action: actionSchema })),
  /** Casts that were already refused when the fight was first played. */
  refused: z.array(refusalSchema),
});

export type Attempt = z.infer<typeof attemptSchema>;
export type Refusal = z.infer<typeof refusalSchema>;

export function refusalsIn(events: readonly CombatEvent[]): Refusal[] {
  return events.flatMap((event) =>
    event.type === 'castRejected'
      ? [{ time: event.time, abilityId: event.abilityId, reason: event.reason }]
      : [],
  );
}

/** Casts that worked the first time but were refused in the replay. */
export function skippedCasts(attempt: Attempt, events: readonly CombatEvent[]): Refusal[] {
  const key = (refusal: Refusal) => `${refusal.time}:${refusal.abilityId}`;
  const expected = attempt.refused.map(key);

  return refusalsIn(events).filter((refusal) => {
    const index = expected.indexOf(key(refusal));
    if (index === -1) {
      return true;
    }
    expected.splice(index, 1);
    return false;
  });
}
