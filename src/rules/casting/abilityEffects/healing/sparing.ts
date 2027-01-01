import { applyEffect, heal, type CombatState } from '@/rules/combat';
import type { Context } from '@/rules/clock';
import type { EffectTarget } from '@/rules/casting/abilityEffects/effect';

/** How long a shield made from spare healing lasts. */
const SPARE_SHIELD_MS = 8000;

/**
 * Heals, and turns a share of what was not needed into a shield, which adds to
 * what is left of the last one from the same ability.
 */
export function healSparing(
  context: Context<CombatState>,
  { effectId, sourceId, targetId }: EffectTarget,
  amount: number,
  spareShare = 0,
): void {
  const spare = heal(context, sourceId, targetId, amount, effectId)?.overheal ?? 0;
  const added = Math.floor(spare * spareShare);
  if (added === 0) {
    return;
  }
  const held = context.state.units[targetId]!.effects.find(
    (effect) => effect.kind === 'shield' && effect.id === effectId,
  );
  applyEffect(context, targetId, {
    id: effectId,
    kind: 'shield',
    sourceId,
    amount: added + (held?.remaining ?? 0),
    durationMs: SPARE_SHIELD_MS,
  });
}
