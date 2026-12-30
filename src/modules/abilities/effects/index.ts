import { z } from 'zod';
import type { CombatState } from '../../combat';
import type { Context } from '../../simulation';
import { compressEffect } from './healing/compress';
import { damageEffect } from './damage/damage';
import { damageOverTimeEffect } from './damage/damageOverTime';
import { dispelEffect } from './status/dispel';
import { equaliseHealthEffect } from './health/equaliseHealth';
import type { CastCheck, EffectDefinition, EffectTarget } from './effect';
import { healEffect } from './healing/heal';
import { healOverTimeEffect } from './healing/healOverTime';
import { modifierEffect } from './status/modifier';
import { pulseEffect } from './healing/pulse';
import { redistributeEffect } from './healing/redistribute';
import { restoreResourceEffect } from './resources/restoreResource';
import { shieldEffect } from './status/shield';
import { spreadNextEffect } from './healing/spreadNext';
import { transferHealthEffect } from './health/transferHealth';

/** Every effect an ability or attack can have. A new one is a new file and a line in each list. */
export const effectSchema = z.discriminatedUnion('type', [
  damageEffect.schema,
  damageOverTimeEffect.schema,
  healEffect.schema,
  shieldEffect.schema,
  healOverTimeEffect.schema,
  modifierEffect.schema,
  dispelEffect.schema,
  compressEffect.schema,
  redistributeEffect.schema,
  spreadNextEffect.schema,
  restoreResourceEffect.schema,
  transferHealthEffect.schema,
  equaliseHealthEffect.schema,
  pulseEffect.schema,
]);

type AbilityEffect = z.infer<typeof effectSchema>;

/** The compiler rejects this if an effect in the schema has no definition. */
const definitions: {
  [Type in AbilityEffect['type']]: EffectDefinition<
    z.ZodType<Extract<AbilityEffect, { type: Type }>>
  >;
} = {
  damage: damageEffect,
  damageOverTime: damageOverTimeEffect,
  heal: healEffect,
  shield: shieldEffect,
  healOverTime: healOverTimeEffect,
  modifier: modifierEffect,
  dispel: dispelEffect,
  compress: compressEffect,
  redistribute: redistributeEffect,
  spreadNext: spreadNextEffect,
  restoreResource: restoreResourceEffect,
  transferHealth: transferHealthEffect,
  equaliseHealth: equaliseHealthEffect,
  pulse: pulseEffect,
};

const definitionOf = (effect: AbilityEffect) =>
  definitions[effect.type] as unknown as EffectDefinition<z.ZodType<AbilityEffect>>;

export function performEffect(
  context: Context<CombatState>,
  effect: AbilityEffect,
  target: EffectTarget,
): void {
  definitionOf(effect).apply(context, effect, target);
}

export const actsOnce = (effect: AbilityEffect) => definitionOf(effect).once === true;

export const leftBy = (effect: AbilityEffect) => definitionOf(effect).leaves ?? effect.type;

export const refusalOf = (effect: AbilityEffect, cast: CastCheck) =>
  definitionOf(effect).refusal?.(cast) ?? null;

export function describeEffect(effect: AbilityEffect, toParty: boolean): string {
  return definitionOf(effect).describe(effect, toParty);
}

export { seconds } from './effect';
