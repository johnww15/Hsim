import type { Charge, Modifier, Refund, StatusEffect, Unit, Weave } from '@/rules/units';
import type { Context } from '@/rules/clock';
import type { CombatState } from '@/rules/combat/state';
import { resourceOf, type ResourceId } from '@/rules/combat/resources';
import { STATUS_KINDS } from './statusKinds';

interface EffectSetup {
  id: string;
  kind: StatusEffect['kind'];
  sourceId: string;
  amount: number;
  /** Left out for an effect that lasts until something removes it. */
  durationMs?: number;
  modifier?: Modifier;
  weave?: Weave;
  charge?: Charge;
  refund?: Refund;
  dispellable?: boolean;
  /** For an effect that acts at intervals. The amount is shared between the ticks. */
  ticks?: {
    everyMs: number;
    run: (amount: number) => void;
    /** What each tick is worth, in order. Left out, the amount is split evenly. */
    amounts?: readonly number[];
    /** Ticks once as it is applied, as well as at each interval after. */
    onApply?: boolean;
  };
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
  const { dispellable = false, weave, charge, refund } = setup;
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
    weave,
    charge,
    refund,
    eventId: 0,
  };
  const expire = () => removeEffect(context, unit, effect, 'expired');
  let firstTick: (() => void) | undefined;
  if (ticks) {
    const even = amount / (durationMs / ticks.everyMs + (ticks.onApply ? 1 : 0));
    let done = 0;
    const tick = () => {
      const perTick = ticks.amounts?.[done++] ?? even;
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
    if (!ticks.onApply) {
      effect.eventId = context.schedule(ticks.everyMs, tick);
    }
    firstTick = ticks.onApply ? tick : undefined;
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
  // Last, so the effect is in place and recorded before it acts.
  firstTick?.();
}

function payRefund(context: Context<CombatState>, effect: StatusEffect): void {
  const caster = context.state.units[effect.sourceId];
  if (effect.refund && caster) {
    const { resource, amount } = effect.refund;
    resourceOf(resource as ResourceId).restore!(context, caster, amount, effect.id);
  }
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
      payRefund(context, shield);
    }
  }
  return left;
}

/**
 * Spends healing on the unit's healing absorbs, oldest first, and returns the healing that gets
 * through to its health.
 */
export function swallowHealing(
  context: Context<CombatState>,
  unit: Unit,
  amount: number,
  ids: { sourceId: string; effectId: string },
): number {
  let left = amount;
  for (const held of unit.effects.filter((effect) => effect.kind === 'healAbsorb')) {
    if (left === 0) {
      break;
    }
    const used = Math.min(left, held.remaining);
    held.remaining -= used;
    left -= used;
    context.state.events.push({
      type: 'healAbsorbed',
      time: context.now,
      ...ids,
      targetId: unit.id,
      absorbId: held.id,
      amount: used,
    });
    if (held.remaining === 0) {
      removeEffect(context, unit, held, 'consumed');
    }
  }
  return left;
}

/** Healing a unit has still to get through before any reaches its health. */
export const healingAbsorb = (unit: Unit) =>
  unit.effects.reduce(
    (total, effect) => total + (effect.kind === 'healAbsorb' ? effect.remaining : 0),
    0,
  );

const isDispellable = (effect: StatusEffect) =>
  effect.dispellable && STATUS_KINDS[effect.kind].harmful;

export const canDispel = (unit: Unit) => unit.effects.some(isDispellable);

/** Takes off every harmful effect that can be dispelled. Helpful ones stay. */
export function dispel(context: Context<CombatState>, targetId: string): void {
  const unit = context.state.units[targetId];
  for (const effect of [...(unit?.effects ?? [])]) {
    if (isDispellable(effect)) {
      removeEffect(context, unit!, effect, 'dispelled');
    }
  }
}

export function removeAllEffects(context: Context<CombatState>, unit: Unit): void {
  for (const effect of [...unit.effects]) {
    removeEffect(context, unit, effect, 'death');
  }
}

/**
 * Takes away the healing over time one unit has put on another, and returns what
 * was still to come from it.
 */
export function consumeHealing(
  context: Context<CombatState>,
  targetId: string,
  sourceId: string,
): number {
  const unit = context.state.units[targetId];
  let total = 0;
  for (const effect of [...(unit?.effects ?? [])]) {
    if (effect.kind === 'healOverTime' && effect.sourceId === sourceId) {
      total += effect.remaining;
      removeEffect(context, unit!, effect, 'consumed');
    }
  }
  return total;
}

/** Uses up a unit's spread, and returns how many more allies it reaches. Zero without one. */
export function takeSpread(context: Context<CombatState>, unitId: string): number {
  const unit = context.state.units[unitId];
  const spread = unit?.effects.find((effect) => effect.kind === 'spread');
  if (!spread) {
    return 0;
  }
  removeEffect(context, unit!, spread, 'consumed');
  return spread.remaining;
}

/** Uses up one effect a unit holds. */
export function consume(context: Context<CombatState>, unit: Unit, effect: StatusEffect): void {
  removeEffect(context, unit, effect, 'consumed');
}
