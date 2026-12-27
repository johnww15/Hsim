import type { Context } from '../simulation';
import { applyDamage } from './damage/applyDamage';
import { applyHealing } from './healing/applyHealing';
import type { CombatState } from './types/state';

export function damage(
  context: Context<CombatState>,
  sourceId: string,
  targetId: string,
  amount: number,
): void {
  const { units, events } = context.state;
  const target = units[targetId];
  if (!target) return;
  const result = applyDamage(target, amount);
  if (result.amount === 0) return;
  events.push({ type: 'damage', time: context.now, sourceId, targetId, amount: result.amount });
  if (result.killed) die(context, targetId);
}

export function heal(
  context: Context<CombatState>,
  sourceId: string,
  targetId: string,
  amount: number,
): void {
  const { units, events } = context.state;
  const target = units[targetId];
  if (!target) return;
  const result = applyHealing(target, amount);
  if (result.effective === 0 && result.overheal === 0) return;
  events.push({ type: 'healing', time: context.now, sourceId, targetId, ...result });
}

/** A death cancels the dead unit's own cast and anything it had queued. */
function die(context: Context<CombatState>, unitId: string): void {
  const { units, events } = context.state;
  events.push({ type: 'death', time: context.now, targetId: unitId });
  const unit = units[unitId];
  if (unit?.queued) {
    context.cancel(unit.queued.eventId);
    unit.queued = null;
  }
  if (!unit?.casting) return;
  context.cancel(unit.casting.eventId);
  events.push({
    type: 'castCancelled',
    time: context.now,
    sourceId: unitId,
    abilityId: unit.casting.abilityId,
  });
  unit.casting = null;
}
