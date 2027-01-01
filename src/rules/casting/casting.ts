import { shortOf, type CombatState, type RejectionReason } from '@/rules/combat';
import { isAlive, type Unit, type Weave } from '@/rules/units';
import type { Context } from '@/rules/clock';
import { actsOnce, performEffect, refusalOf } from './abilityEffects';
import { pay } from './costs';
import { spreadTo } from './targets/spread';
import { aimedBy, isValidTarget, targetOf, teamOf } from './targets/targeting';
import type { Ability } from './schema';
import {
  boostOf,
  branchesOf,
  leaveWeave,
  SWIFT_PACE,
  takeWeave,
  threadChannel,
  weaveFor,
} from './weave';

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
  const short = shortOf(source, ability.cost);
  if (short) {
    return short;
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

/** Who is hit is decided as the effects land, not when the cast starts. */
function applyEffects(
  context: Context<CombatState>,
  request: CastRequest,
  ability: Ability,
  weave: Weave | undefined,
): void {
  const { units } = context.state;
  const { sourceId, targetId, abilityId } = request;
  const aimed = aimedBy(units, ability, units[sourceId]!, units[targetId]!);
  const hit = [...aimed, ...spreadTo(context, request, ability)];
  const branches = branchesOf(context, weave, ability, request);
  // A channel's ticks would replace one another if each arrived over time.
  const boost = ability.channel ? { ...boostOf(weave), overTime: undefined } : boostOf(weave);
  const reached = [
    ...hit.map((unit) => ({ unit, boost })),
    ...branches.units.map((unit) => ({ unit, boost: branches.boost })),
  ];
  for (const effect of ability.effects) {
    const targets = actsOnce(effect) ? [{ unit: units[sourceId]!, boost }] : reached;
    for (const target of targets) {
      const ids = { effectId: abilityId, sourceId, targetId: target.unit.id };
      performEffect(context, effect, { ...ids, boost: target.boost });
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
  timing: { tickMs: number; endsAt: number },
  weave: Weave | undefined,
): number {
  return context.schedule(timing.tickMs, () => {
    const source = context.state.units[request.sourceId]!;
    applyEffects(context, request, ability, weave);
    // The effects may have ended the channel, by killing someone.
    if (!source.casting) {
      return;
    }
    if (context.now < timing.endsAt) {
      source.casting.eventId = scheduleTick(context, request, ability, timing, weave);
      return;
    }
    source.casting = null;
    context.state.events.push({ type: 'castFinished', time: context.now, ...request });
  });
}

/** The cost is paid when the cast lands, so a cancelled cast costs nothing. */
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
  const weave = takeWeave(context, source, ability);
  applyEffects(context, request, ability, weave);
  leaveWeave(context, source, ability);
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
  const targetId = ability
    ? targetOf(units, ability, sourceId, pressed.targetId)
    : pressed.targetId;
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
  // A swift weave halves the time, and a channel's ticks come closer together.
  const pace = weaveFor(source, ability) === 'swift' ? SWIFT_PACE : 1;
  const castMs = ability.castMs * pace;
  const endsAt = time + castMs;
  const channelled = ability.channel !== undefined;
  let eventId: number;
  if (channelled) {
    // A channel is paid for up front, since stopping it early keeps what it did.
    pay(context, source, ability);
    const weave = takeWeave(context, source, ability);
    threadChannel(context, weave, ability, source.id);
    const timing = { tickMs: ability.channel!.tickMs * pace, endsAt };
    eventId = scheduleTick(context, request, ability, timing, weave);
    leaveWeave(context, source, ability);
  } else {
    eventId = context.schedule(castMs, () => land(context, request, ability));
  }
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
