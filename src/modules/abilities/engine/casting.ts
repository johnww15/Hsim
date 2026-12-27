import { damage, heal, type CombatState, type RejectionReason } from '../../combat';
import { isAlive, type Unit } from '../../entities';
import type { Context } from '../../simulation';
import type { Ability } from '../types/schema';

export interface CastRequest {
  sourceId: string;
  targetId: string;
  abilityId: string;
}

function isValidTarget(source: Unit, target: Unit | undefined, ability: Ability): target is Unit {
  if (!target || !isAlive(target)) return false;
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
  events.push({ type: 'castFinished', time: context.now, sourceId, targetId, abilityId });
  for (const effect of ability.effects) {
    const resolve = effect.type === 'heal' ? heal : damage;
    resolve(context, sourceId, targetId, effect.amount);
  }
}

/** Starts a cast if it is allowed, and records why not if it is refused. */
export function startCast(
  context: Context<CombatState>,
  request: CastRequest,
  abilities: ReadonlyMap<string, Ability>,
  gcdMs: number,
): boolean {
  const { units, events } = context.state;
  const { sourceId, targetId, abilityId } = request;
  const source = units[sourceId];
  const ability = abilities.get(abilityId);
  const time = context.now;

  const reason =
    !ability || !source ? 'unknownAbility' : rejectionFor(time, source, units[targetId], ability);
  if (!ability || !source || reason) {
    const why = reason ?? 'unknownAbility';
    events.push({ type: 'castRejected', time, sourceId, abilityId, reason: why });
    return false;
  }

  source.gcdEndsAt = time + gcdMs;
  events.push({ type: 'castStarted', time, sourceId, targetId, abilityId });
  if (ability.castMs === 0) {
    land(context, request, ability);
  } else {
    const eventId = context.schedule(ability.castMs, () => land(context, request, ability));
    const endsAt = time + ability.castMs;
    source.casting = { abilityId, targetId, startedAt: time, endsAt, eventId };
  }
  return true;
}
