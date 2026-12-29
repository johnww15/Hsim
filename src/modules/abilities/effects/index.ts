import { z } from 'zod';
import type { CombatState } from '../../combat';
import type { Context } from '../../simulation';
import { damageEffect } from './damage';
import type { EffectDefinition, EffectTarget } from './effect';
import { healEffect } from './heal';
import { healOverTimeEffect } from './healOverTime';
import { modifierEffect } from './modifier';
import { shieldEffect } from './shield';

/** Every effect an ability can have. A new one is a new file and a line in each list. */
export const effectSchema = z.discriminatedUnion('type', [
  damageEffect.schema,
  healEffect.schema,
  shieldEffect.schema,
  healOverTimeEffect.schema,
  modifierEffect.schema,
]);

export type AbilityEffect = z.infer<typeof effectSchema>;

/** The compiler rejects this if an effect in the schema has no definition. */
const definitions: {
  [Type in AbilityEffect['type']]: EffectDefinition<
    z.ZodType<Extract<AbilityEffect, { type: Type }>>
  >;
} = {
  damage: damageEffect,
  heal: healEffect,
  shield: shieldEffect,
  healOverTime: healOverTimeEffect,
  modifier: modifierEffect,
};

const definitionOf = (effect: AbilityEffect) =>
  definitions[effect.type] as unknown as EffectDefinition<z.ZodType<AbilityEffect>>;

export function applyAbilityEffect(
  context: Context<CombatState>,
  effect: AbilityEffect,
  target: EffectTarget,
): void {
  definitionOf(effect).apply(context, effect, target);
}

export function describeEffect(effect: AbilityEffect, toParty: boolean): string {
  return definitionOf(effect).describe(effect, toParty);
}

export { seconds } from './effect';
