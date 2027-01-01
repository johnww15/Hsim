import { isAlive, type Unit } from '@/rules/units';
import type { Context } from '@/rules/clock';
import { applyDamage } from './applyDamage';
import { modified } from '@/rules/combat/statuses/modifiers';
import { absorb, removeAllEffects, swallowHealing } from '@/rules/combat/statuses/statusEffects';
import { applyHealing } from './applyHealing';
import type { CombatState } from '@/rules/combat/state';

export function damage(
  context: Context<CombatState>,
  sourceId: string,
  targetId: string,
  amount: number,
  effectId: string,
): void {
  const { units, events } = context.state;
  const target = units[targetId];
  if (!target || !isAlive(target)) {
    return;
  }
  const dealt = modified(amount, units[sourceId], 'damageDealt');
  const incoming = modified(dealt, target, 'damageTaken');
  const result = applyDamage(target, absorb(context, target, incoming, effectId));
  if (result.amount === 0) {
    return;
  }
  const dealtBy = { sourceId, targetId, effectId };
  events.push({ type: 'damage', time: context.now, ...dealtBy, amount: result.amount });
  if (result.killed) {
    die(context, targetId);
  }
}

export function heal(
  context: Context<CombatState>,
  sourceId: string,
  targetId: string,
  amount: number,
  effectId: string,
): { effective: number; overheal: number } | null {
  const { units, events } = context.state;
  const target = units[targetId];
  if (!target) {
    return null;
  }
  const received = modified(amount, target, 'healingReceived');
  const through = isAlive(target)
    ? swallowHealing(context, target, received, { sourceId, effectId })
    : received;
  const result = applyHealing(target, through);
  if (result.effective === 0 && result.overheal === 0) {
    return null;
  }
  events.push({ type: 'healing', time: context.now, sourceId, targetId, effectId, ...result });
  return result;
}

/** Takes health directly: no shield or modifier touches it. It can kill. */
export function loseHealth(
  context: Context<CombatState>,
  targetId: string,
  amount: number,
  effectId: string,
): void {
  const { units, events } = context.state;
  const target = units[targetId];
  if (!target || !isAlive(target) || amount <= 0) {
    return;
  }
  const lost = Math.min(amount, target.health);
  target.health -= lost;
  events.push({ type: 'healthLost', time: context.now, targetId, effectId, amount: lost });
  if (target.health === 0) {
    die(context, targetId);
  }
}

/**
 * Passes health from one living unit to another. The giver keeps at least one,
 * and the taker no more than it can hold.
 */
export function moveHealth(
  context: Context<CombatState>,
  ids: { sourceId: string; fromId: string; targetId: string; effectId: string },
  amount: number,
): void {
  const { units, events } = context.state;
  const from = units[ids.fromId];
  const to = units[ids.targetId];
  if (!from || !to || !isAlive(from) || !isAlive(to)) {
    return;
  }
  const moved = Math.min(amount, from.health - 1, to.maxHealth - to.health);
  if (moved <= 0) {
    return;
  }
  from.health -= moved;
  to.health += moved;
  events.push({ type: 'healthMoved', time: context.now, ...ids, amount: moved });
}

/**
 * Stops the cast in progress. An ordinary cast has not been paid for yet; a
 * channel has, and keeps the ticks already done.
 */
export function cancelCast(context: Context<CombatState>, unit: Unit): void {
  if (!unit.casting) {
    return;
  }
  context.cancel(unit.casting.eventId);
  context.state.events.push({
    type: 'castCancelled',
    time: context.now,
    sourceId: unit.id,
    abilityId: unit.casting.abilityId,
  });
  unit.casting = null;
}

function dropQueued(context: Context<CombatState>, unit: Unit): void {
  if (!unit.queued) {
    return;
  }
  context.cancel(unit.queued.eventId);
  unit.queued = null;
}

/**
 * A death stops the dead unit's own casting, and anyone else's cast or queued
 * press that was aimed at it.
 */
function die(context: Context<CombatState>, unitId: string): void {
  const { units, events } = context.state;
  events.push({ type: 'death', time: context.now, targetId: unitId });
  removeAllEffects(context, units[unitId]!);
  for (const unit of Object.values(units)) {
    if (unit.id === unitId || unit.queued?.targetId === unitId) {
      dropQueued(context, unit);
    }
    if (unit.id === unitId || unit.casting?.targetId === unitId) {
      cancelCast(context, unit);
    }
  }
}
