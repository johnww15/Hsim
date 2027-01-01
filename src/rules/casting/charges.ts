import { applyEffect, consume, type CombatState } from '@/rules/combat';
import { isAlive, type StatusEffect, type Unit } from '@/rules/units';
import type { Context } from '@/rules/clock';
import { healSparing } from './abilityEffects/healing/sparing';

const share = (unit: Unit) => unit.health / unit.maxHealth;

/** The living ally worst off who is not already waiting on this one. */
function nextHolder(context: Context<CombatState>, from: Unit, id: string): Unit | undefined {
  return Object.values(context.state.units)
    .filter(
      (unit) =>
        unit.team === from.team &&
        unit.id !== from.id &&
        isAlive(unit) &&
        !unit.effects.some((effect) => effect.kind === 'charge' && effect.id === id),
    )
    .sort((one, other) => share(one) - share(other))[0];
}

function spring(context: Context<CombatState>, unit: Unit, held: StatusEffect): void {
  const { heal, jumps, spareShare } = held.charge!;
  const target = { effectId: held.id, sourceId: held.sourceId, targetId: unit.id };
  consume(context, unit, held);
  healSparing(context, target, heal, spareShare);

  const next = jumps > 1 ? nextHolder(context, unit, held.id) : undefined;
  if (next) {
    applyEffect(context, next.id, {
      id: held.id,
      kind: 'charge',
      sourceId: held.sourceId,
      amount: jumps - 1,
      charge: { ...held.charge!, jumps: jumps - 1 },
    });
  }
}

/**
 * Sets off the heals waiting on anyone who has just taken damage. Who holds one
 * is settled first, so a blow to everyone moves each on only once.
 */
export function springCharges(context: Context<CombatState>): void {
  const { events, units, reacted } = context.state;
  const hurt = new Set<string>();
  for (let i = reacted; i < events.length; i++) {
    const event = events[i]!;
    if (event.type === 'damage') {
      hurt.add(event.targetId);
    }
  }
  const due = [...hurt].flatMap((id) => {
    const unit = units[id]!;
    return isAlive(unit)
      ? unit.effects.filter((effect) => effect.charge).map((effect) => ({ unit, effect }))
      : [];
  });
  for (const { unit, effect } of due) {
    spring(context, unit, effect);
  }
  context.state.reacted = events.length;
}
