import { z } from 'zod';
import { DIRECTIONS, REJECTION_REASONS, type CombatEvent } from '@/rules/combat';
import { encounterSchema } from '@/rules/fight/schema';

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
  /** 17 since a cleanse with nothing to take off is refused; older saves are not loaded. */
  version: z.literal(17),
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

/** One press of an ability in an attempt, and why it did nothing if it did. */
export interface Press {
  time: number;
  abilityId: string;
  targetId: string;
  refused?: Refusal['reason'];
}

export function pressesIn(attempt: Attempt): Press[] {
  const presses: Press[] = attempt.actions.flatMap(({ time, action }) =>
    action.type === 'cast'
      ? [{ time, abilityId: action.abilityId, targetId: action.targetId }]
      : [],
  );
  // A press held in the queue can be refused later than it was made.
  for (const refusal of attempt.refused) {
    const press = presses.findLast(
      (entry) =>
        entry.abilityId === refusal.abilityId && entry.time <= refusal.time && !entry.refused,
    );
    if (press) {
      press.refused = refusal.reason;
    }
  }
  return presses;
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
