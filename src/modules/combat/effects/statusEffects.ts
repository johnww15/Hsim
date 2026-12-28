import type { StatusEffect, Unit } from '../../entities';
import type { Context } from '../../simulation';
import type { CombatState } from '../types/state';

export interface EffectSetup {
  id: string;
  kind: StatusEffect['kind'];
  sourceId: string;
  amount: number;
  durationMs: number;
}

type RemovalReason = 'expired' | 'consumed' | 'refreshed';

/** Takes an effect off a unit and records what was left unused. */
function removeEffect(
  context: Context<CombatState>,
  unit: Unit,
  effect: StatusEffect,
  reason: RemovalReason,
): void {
  context.cancel(effect.eventId);
  unit.effects = unit.effects.filter((other) => other !== effect);
  context.state.events.push({
    type: 'effectRemoved',
    time: context.now,
    targetId: unit.id,
    effectId: effect.id,
    reason,
    remaining: effect.remaining,
  });
}

/**
 * Puts a timed effect on a unit. Applying one it already has replaces it, with
 * the full amount and duration. The two never add up.
 */
export function applyEffect(
  context: Context<CombatState>,
  targetId: string,
  setup: EffectSetup,
): void {
  const unit = context.state.units[targetId];
  if (!unit || unit.health === 0) return;
  const { id, kind, sourceId, amount, durationMs } = setup;
  const old = unit.effects.find((effect) => effect.id === id);
  if (old) removeEffect(context, unit, old, 'refreshed');

  const eventId = context.schedule(durationMs, () => removeEffect(context, unit, effect, 'expired'));
  const effect = { id, kind, sourceId, remaining: amount, expiresAt: context.now + durationMs, eventId };
  unit.effects.push(effect);
  context.state.events.push({
    type: 'effectApplied',
    time: context.now,
    sourceId,
    targetId,
    effectId: id,
    amount,
  });
}

/** Uses up shields, oldest first, and returns the damage that gets through. */
export function absorb(context: Context<CombatState>, unit: Unit, amount: number): number {
  let left = amount;
  for (const shield of unit.effects.filter((effect) => effect.kind === 'shield')) {
    if (left === 0) break;
    const used = Math.min(left, shield.remaining);
    shield.remaining -= used;
    left -= used;
    context.state.events.push({
      type: 'absorbed',
      time: context.now,
      sourceId: shield.sourceId,
      targetId: unit.id,
      effectId: shield.id,
      amount: used,
    });
    if (shield.remaining === 0) removeEffect(context, unit, shield, 'consumed');
  }
  return left;
}
