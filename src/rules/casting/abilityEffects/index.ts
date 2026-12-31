import { z } from 'zod';
import type { CombatState } from '../../combat';
import type { Context } from '../../clock';
import { chargeEffect } from './charge';
import { compressEffect } from './compress';
import { damageEffect } from './damage';
import { damageOverTimeEffect } from './damageOverTime';
import { dispelEffect } from './dispel';
import { equaliseHealthEffect } from './equaliseHealth';
import type { CastCheck, EffectDefinition, EffectTarget } from './effect';
import { healEffect } from './heal';
import { healOverTimeEffect } from './healOverTime';
import { modifierEffect } from './modifier';
import { pulseEffect } from './pulse';
import { redistributeEffect } from './redistribute';
import { restoreResourceEffect } from './restoreResource';
import { shieldEffect } from './shield';
import { spreadNextEffect } from './spreadNext';
import { transferHealthEffect } from './transferHealth';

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
  chargeEffect.schema,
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
  charge: chargeEffect,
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

export const statsOf = (effect: AbilityEffect, toGroup: boolean) =>
  definitionOf(effect).stats(effect, toGroup);

export { seconds, type Stat } from './effect';
