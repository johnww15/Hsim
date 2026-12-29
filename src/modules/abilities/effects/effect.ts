import { z } from 'zod';
import type { CombatState } from '../../combat';
import type { Context } from '../../simulation';

/** Where one effect of an ability or attack is going. */
export interface EffectTarget {
  /** The ability or attack it comes from, which a lasting effect is known by. */
  effectId: string;
  sourceId: string;
  targetId: string;
}

/** Everything one kind of ability effect needs to say about itself. */
export interface EffectDefinition<Schema extends z.ZodType> {
  schema: Schema;
  apply(context: Context<CombatState>, effect: z.infer<Schema>, target: EffectTarget): void;
  /** For the tooltip. `toParty` is true when every party member gets it. */
  describe(effect: z.infer<Schema>, toParty: boolean): string;
}

export function defineEffect<Schema extends z.ZodType>(
  definition: EffectDefinition<Schema>,
): EffectDefinition<Schema> {
  return definition;
}

export const amount = z.int().positive();
export const seconds = (ms: number) => `${ms / 1000} s`;
export const eachMember = (toParty: boolean) => (toParty ? ' each party member' : '');
