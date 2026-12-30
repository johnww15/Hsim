import { z } from 'zod';
import type { CombatState, RejectionReason } from '../../combat';
import type { Unit } from '../../entities';
import type { Context } from '../../simulation';

/** Where one effect of an ability or attack is going. */
export interface EffectTarget {
  /** The ability or attack it comes from, which a lasting effect is known by. */
  effectId: string;
  sourceId: string;
  targetId: string;
}

/** Who a cast is about to reach, for an effect to say whether it would do anything. */
export interface CastCheck {
  sourceId: string;
  /** The units the ability is aimed at. */
  aimed: Unit[];
  /** The caster's living team. */
  team: Unit[];
}

/**
 * One labelled number in a tooltip. The same thing always has the same label:
 * "Heal", "Self heal", "Duration", "Total", "Additional targets" (as "+1") and
 * "Min reduction".
 */
export type Stat = [label: string, value: string];

/** Everything one kind of ability effect needs to say about itself. */
export interface EffectDefinition<Schema extends z.ZodType> {
  schema: Schema;
  /** Acts once for the whole cast, not once for each unit a party ability hits. */
  once?: boolean;
  /**
   * The kind of lasting effect it leaves, where that is not its own type. An
   * ability cannot have two that leave the same kind.
   */
  leaves?: string;
  /** Why casting it now would do nothing, so the cast is refused and costs nothing. */
  refusal?(cast: CastCheck): RejectionReason | null;
  apply(context: Context<CombatState>, effect: z.infer<Schema>, target: EffectTarget): void;
  /** Its numbers, for the tooltip. `toParty` is true when every party member gets it. */
  stats(effect: z.infer<Schema>, toParty: boolean): Stat[];
}

export function defineEffect<Schema extends z.ZodType>(
  definition: EffectDefinition<Schema>,
): EffectDefinition<Schema> {
  return definition;
}

/** Splits a whole number into whole parts that add up to exactly it. */
export function inParts(total: number, parts: number): number[] {
  const upTo = (part: number) => Math.round((total * part) / parts);
  return Array.from({ length: parts }, (_, part) => upTo(part + 1) - upTo(part));
}

export const amount = z.int().positive();
export const seconds = (ms: number) => `${ms / 1000} s`;
