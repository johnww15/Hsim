import { applyEffect, damage, heal, type CombatState, type RejectionReason } from '../../combat';
import { isAlive, type Unit } from '../../entities';
import type { Context } from '../../simulation';
import type { Ability } from '../types/schema';

/** What an encounter decides about casting. */
export interface CastingRules {
  abilities: ReadonlyMap<string, Ability>;
  gcdMs: number;
  /** How long before being free a press is remembered. */
  queueWindowMs: number;
}

export interface CastRequest {
  sourceId: string;
  targetId: string;
  abilityId: string;
}

function isValidTarget(source: Unit, target: Unit | undefined, ability: Ability): target is Unit {
  if (!target || !isAlive(target)) return false;
  // A party ability is aimed at the caster, which stands for the whole team.
  if (ability.target === 'party') return target.id === source.id;
  return (ability.target === 'ally') === (source.team === target.team);
}

function rejectionFor(
  now: number,
  source: Unit,
  target: Unit | undefined,
  ability: Ability,
): RejectionReason | null {
  if (!isAlive(source)) return 'casterDead';
  if (source.casting) return 'alreadyCasting';
  if (now < source.gcdEndsAt) return 'onGlobalCooldown';
  if (now < (source.cooldowns[ability.id] ?? 0)) return 'onCooldown';
  if (!isValidTarget(source, target, ability)) return 'invalidTarget';
  if (source.mana < ability.manaCost) return 'notEnoughMana';
  return null;
}

/** Mana is paid when the cast lands, so a cancelled cast costs nothing. */
function land(context: Context<CombatState>, request: CastRequest, ability: Ability): void {
  const { units, events } = context.state;
  const source = units[request.sourceId];
  if (!source) return;
  source.casting = null;
  const { sourceId, targetId, abilityId } = request;

  if (!isValidTarget(source, units[targetId], ability)) {
    events.push({ type: 'castCancelled', time: context.now, sourceId, abilityId });
    return;
  }
  source.mana -= ability.manaCost;
  if (ability.cooldownMs > 0) source.cooldowns[abilityId] = context.now + ability.cooldownMs;
  events.push({ type: 'castFinished', time: context.now, sourceId, targetId, abilityId });
  // Who is hit is decided as the cast lands, not when it starts.
  const hit =
    ability.target === 'party'
      ? Object.values(units).filter((unit) => unit.team === source.team && isAlive(unit))
      : [units[targetId]!];
  for (const effect of ability.effects) {
    for (const unit of hit) {
      if (effect.type === 'shield') {
        const { amount, durationMs } = effect;
        const setup = { id: abilityId, kind: effect.type, sourceId, amount, durationMs };
        applyEffect(context, unit.id, setup);
      } else if (effect.type === 'healOverTime') {
        const { everyMs, durationMs } = effect;
        const amount = effect.amount * (durationMs / everyMs);
        const run = (tickAmount: number) => heal(context, sourceId, unit.id, tickAmount);
        const setup = { id: abilityId, kind: effect.type, sourceId, amount, durationMs };
        applyEffect(context, unit.id, { ...setup, ticks: { everyMs, run } });
      } else {
        const resolve = effect.type === 'heal' ? heal : damage;
        resolve(context, sourceId, unit.id, effect.amount);
      }
    }
  }
}

/**
 * Remembers a press that arrives just before the caster is free. Returns false
 * if it is too early, or could not work even then. A newer press replaces it.
 */
function queueCast(
  context: Context<CombatState>,
  request: CastRequest,
  ability: Ability,
  rules: CastingRules,
): boolean {
  const { units } = context.state;
  const source = units[request.sourceId]!;
  const freeAt = Math.max(source.casting?.endsAt ?? 0, source.gcdEndsAt);
  const wait = freeAt - context.now;
  if (wait > rules.queueWindowMs) return false;
  if ((source.cooldowns[ability.id] ?? 0) > freeAt) return false;
  if (!isValidTarget(source, units[request.targetId], ability)) return false;

  if (source.queued) context.cancel(source.queued.eventId);
  const eventId = context.schedule(wait, () => {
    source.queued = null;
    startCast(context, request, rules);
  });
  source.queued = { abilityId: request.abilityId, targetId: request.targetId, eventId };
  return true;
}

/**
 * Starts a cast, or queues it if the caster is about to be free. Records why
 * if it is refused.
 */
export function startCast(
  context: Context<CombatState>,
  pressed: CastRequest,
  rules: CastingRules,
): void {
  const { units, events } = context.state;
  const { sourceId, abilityId } = pressed;
  const source = units[sourceId];
  const ability = rules.abilities.get(abilityId);
  // Whatever was selected or hovered does not matter to a party ability.
  const targetId = ability?.target === 'party' ? sourceId : pressed.targetId;
  const request = { sourceId, targetId, abilityId };
  const time = context.now;
  const refuse = (reason: RejectionReason) =>
    events.push({ type: 'castRejected', time, sourceId, abilityId, reason });

  if (!source || !ability) {
    refuse('unknownAbility');
    return;
  }
  const reason = rejectionFor(time, source, units[targetId], ability);
  const busy = reason === 'alreadyCasting' || reason === 'onGlobalCooldown';
  if (busy && queueCast(context, request, ability, rules)) return;
  if (reason) {
    refuse(reason);
    return;
  }

  source.gcdEndsAt = time + rules.gcdMs;
  events.push({ type: 'castStarted', time, sourceId, targetId, abilityId });
  if (ability.castMs === 0) {
    land(context, request, ability);
  } else {
    const eventId = context.schedule(ability.castMs, () => land(context, request, ability));
    const endsAt = time + ability.castMs;
    source.casting = { abilityId, targetId, startedAt: time, endsAt, eventId };
  }
}
