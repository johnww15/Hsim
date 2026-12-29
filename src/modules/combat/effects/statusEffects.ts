import type { Modifier, StatusEffect, Unit } from '../../entities';
import type { Context } from '../../simulation';
import type { CombatState } from '../types/state';
import { STATUS_KINDS } from './statusKinds';

export interface EffectSetup {
  id: string;
  kind: StatusEffect['kind'];
  sourceId: string;
  amount: number;
  /** Left out for an effect that lasts until something removes it. */
  durationMs?: number;
  modifier?: Modifier;
  dispellable?: boolean;
  /** For an effect that acts at intervals. The amount is shared between the ticks. */
  ticks?: { everyMs: number; run: (amount: number) => void };
}

type RemovalReason = 'expired' | 'consumed' | 'refreshed' | 'dispelled' | 'death';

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
    kind: effect.kind,
    reason,
    remaining: effect.remaining,
  });
}

/**
 * Puts a timed effect on a unit. Applying one it already has, of the same id and
 * kind, replaces it with the full amount and duration. The two never add up.
 */
export function applyEffect(
  context: Context<CombatState>,
  targetId: string,
  setup: EffectSetup,
): void {
  const unit = context.state.units[targetId];
  if (!unit || unit.health === 0) {
    return;
  }
  const { id, kind, sourceId, amount, durationMs = Infinity, modifier, ticks } = setup;
  const { dispellable = false } = setup;
  // Modifiers of different stats are different effects, even from one source.
  const old = unit.effects.find(
    (effect) =>
      effect.id === id && effect.kind === kind && effect.modifier?.stat === modifier?.stat,
  );
  if (old) {
    removeEffect(context, unit, old, 'refreshed');
  }

  const effect = {
    id,
    kind,
    sourceId,
    remaining: amount,
    expiresAt: context.now + durationMs,
    durationMs,
    dispellable,
    modifier,
    eventId: 0,
  };
  const expire = () => removeEffect(context, unit, effect, 'expired');
  if (ticks) {
    const perTick = amount / (durationMs / ticks.everyMs);
    const tick = () => {
      effect.remaining -= perTick;
      ticks.run(perTick);
      // The tick itself may have killed the holder, which removes the effect.
      if (!unit.effects.includes(effect)) {
        return;
      }
      if (effect.remaining <= 0) {
        expire();
      } else {
        effect.eventId = context.schedule(ticks.everyMs, tick);
      }
    };
    effect.eventId = context.schedule(ticks.everyMs, tick);
  } else if (durationMs !== Infinity) {
    effect.eventId = context.schedule(durationMs, expire);
  }
  unit.effects.push(effect);
  context.state.events.push({
    type: 'effectApplied',
    time: context.now,
    sourceId,
    targetId,
    effectId: id,
    kind,
    amount,
  });
}

/** Uses up shields, oldest first, and returns the damage that gets through. */
export function absorb(
  context: Context<CombatState>,
  unit: Unit,
  amount: number,
  attackId: string,
): number {
  let left = amount;
  for (const shield of unit.effects.filter((effect) => STATUS_KINDS[effect.kind].absorbs)) {
    if (left === 0) {
      break;
    }
    const used = Math.min(left, shield.remaining);
    shield.remaining -= used;
    left -= used;
    context.state.events.push({
      type: 'absorbed',
      time: context.now,
      sourceId: shield.sourceId,
      targetId: unit.id,
      effectId: shield.id,
      attackId,
      amount: used,
    });
    if (shield.remaining === 0) {
      removeEffect(context, unit, shield, 'consumed');
    }
  }
  return left;
}

/** Takes off every harmful effect that can be dispelled. Helpful ones stay. */
export function dispel(context: Context<CombatState>, targetId: string): void {
  const unit = context.state.units[targetId];
  for (const effect of [...(unit?.effects ?? [])]) {
    if (effect.dispellable && STATUS_KINDS[effect.kind].harmful) {
      removeEffect(context, unit!, effect, 'dispelled');
    }
  }
}

export function removeAllEffects(context: Context<CombatState>, unit: Unit): void {
  for (const effect of [...unit.effects]) {
    removeEffect(context, unit, effect, 'death');
  }
}
