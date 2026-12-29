import type { CombatState, RejectionReason } from '../../combat';
import { isAlive, type Unit } from '../../entities';
import type { Context } from '../../simulation';
import { actsOnce, performEffect, refusalOf } from '../effects';
import { spreadTo } from './spread';
import type { Ability } from '../types/schema';

/** What an encounter decides about casting. */
interface CastingRules {
  abilities: ReadonlyMap<string, Ability>;
  gcdMs: number;
  /** How long before being free a press is remembered. */
  queueWindowMs: number;
}

interface CastRequest {
  sourceId: string;
  targetId: string;
  abilityId: string;
}

/** For a party ability the caster stands for the whole team. */
const aimsAtCaster = (ability: Ability) => ability.target === 'self' || ability.target === 'party';

const teamOf = (units: CombatState['units'], sourceId: string) =>
  Object.values(units).filter((unit) => unit.team === units[sourceId]!.team && isAlive(unit));

/** The units an ability is aimed at. */
const aimedBy = (units: CombatState['units'], ability: Ability, source: Unit, target: Unit) =>
  ability.target === 'party' ? teamOf(units, source.id) : [target];

function isValidTarget(source: Unit, target: Unit | undefined, ability: Ability): target is Unit {
  if (!target || !isAlive(target)) {
    return false;
  }
  if (aimsAtCaster(ability)) {
    return target.id === source.id;
  }
  return (ability.target === 'ally') === (source.team === target.team);
}

function rejectionFor(
  now: number,
  source: Unit,
  target: Unit | undefined,
  ability: Ability,
  units: CombatState['units'],
): RejectionReason | null {
  if (!isAlive(source)) {
    return 'casterDead';
  }
  if (source.casting) {
    return 'alreadyCasting';
  }
  if (!ability.offGcd && now < source.gcdEndsAt) {
    return 'onGlobalCooldown';
  }
  if (now < (source.cooldowns[ability.id] ?? 0)) {
    return 'onCooldown';
  }
  if (!isValidTarget(source, target, ability)) {
    return 'invalidTarget';
  }
  if (source.mana < ability.manaCost) {
    return 'notEnoughMana';
  }
  const cast = {
    sourceId: source.id,
    aimed: aimedBy(units, ability, source, target),
    team: teamOf(units, source.id),
  };
  for (const effect of ability.effects) {
    const reason = refusalOf(effect, cast);
    if (reason) {
      return reason;
    }
  }
  return null;
}

/** Spends the mana and starts the ability's own cooldown. */
function pay(context: Context<CombatState>, source: Unit, ability: Ability): void {
  source.mana -= ability.manaCost;
  context.state.events.push({
    type: 'manaSpent',
    time: context.now,
    sourceId: source.id,
    abilityId: ability.id,
    amount: ability.manaCost,
  });
  if (ability.cooldownMs > 0) {
    source.cooldowns[ability.id] = context.now + ability.cooldownMs;
  }
}

/** Who is hit is decided as the effects land, not when the cast starts. */
function applyEffects(context: Context<CombatState>, request: CastRequest, ability: Ability): void {
  const { units } = context.state;
  const { sourceId, targetId, abilityId } = request;
  const aimed = aimedBy(units, ability, units[sourceId]!, units[targetId]!);
  const hit = [...aimed, ...spreadTo(context, request, ability)];
  for (const effect of ability.effects) {
    for (const unit of actsOnce(effect) ? [units[sourceId]!] : hit) {
      performEffect(context, effect, { effectId: abilityId, sourceId, targetId: unit.id });
    }
  }
}

/**
 * Schedules the next tick of a channel. A death or a move cancels it, which
 * ends the channel with the earlier ticks kept.
 */
function scheduleTick(
  context: Context<CombatState>,
  request: CastRequest,
  ability: Ability,
  endsAt: number,
): number {
  return context.schedule(ability.channel!.tickMs, () => {
    const source = context.state.units[request.sourceId]!;
    applyEffects(context, request, ability);
    // The effects may have ended the channel, by killing someone.
    if (!source.casting) {
      return;
    }
    if (context.now < endsAt) {
      source.casting.eventId = scheduleTick(context, request, ability, endsAt);
      return;
    }
    source.casting = null;
    context.state.events.push({ type: 'castFinished', time: context.now, ...request });
  });
}

/** Mana is paid when the cast lands, so a cancelled cast costs nothing. */
function land(context: Context<CombatState>, request: CastRequest, ability: Ability): void {
  const { units, events } = context.state;
  const source = units[request.sourceId];
  if (!source) {
    return;
  }
  source.casting = null;
  const { sourceId, targetId, abilityId } = request;

  if (!isValidTarget(source, units[targetId], ability)) {
    events.push({ type: 'castCancelled', time: context.now, sourceId, abilityId });
    return;
  }
  pay(context, source, ability);
  events.push({ type: 'castFinished', time: context.now, sourceId, targetId, abilityId });
  applyEffects(context, request, ability);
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
  if (wait > rules.queueWindowMs) {
    return false;
  }
  if ((source.cooldowns[ability.id] ?? 0) > freeAt) {
    return false;
  }
  if (!isValidTarget(source, units[request.targetId], ability)) {
    return false;
  }

  if (source.queued) {
    context.cancel(source.queued.eventId);
  }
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
  // Whatever was selected or hovered does not matter to one that needs no target.
  const targetId = ability && aimsAtCaster(ability) ? sourceId : pressed.targetId;
  const request = { sourceId, targetId, abilityId };
  const time = context.now;
  const refuse = (reason: RejectionReason) =>
    events.push({ type: 'castRejected', time, sourceId, abilityId, reason });

  if (!source || !ability) {
    refuse('unknownAbility');
    return;
  }
  const reason = rejectionFor(time, source, units[targetId], ability, units);
  const busy = reason === 'alreadyCasting' || reason === 'onGlobalCooldown';
  if (busy && queueCast(context, request, ability, rules)) {
    return;
  }
  if (reason) {
    refuse(reason);
    return;
  }

  if (!ability.offGcd) {
    source.gcdEndsAt = time + rules.gcdMs;
  }
  events.push({ type: 'castStarted', time, sourceId, targetId, abilityId });
  if (ability.castMs === 0) {
    land(context, request, ability);
    return;
  }
  const endsAt = time + ability.castMs;
  const channelled = ability.channel !== undefined;
  // A channel is paid for up front, since stopping it early keeps what it did.
  if (channelled) {
    pay(context, source, ability);
  }
  const eventId = channelled
    ? scheduleTick(context, request, ability, endsAt)
    : context.schedule(ability.castMs, () => land(context, request, ability));
  const stopsOnMove = ability.stopsOnMove ?? true;
  source.casting = {
    abilityId,
    targetId,
    startedAt: time,
    endsAt,
    eventId,
    channelled,
    stopsOnMove,
  };
}
