import { applyEffect, consume, type CombatState } from '@/rules/combat';
import { isAlive, type Unit, type Weave } from '@/rules/units';
import type { Context } from '@/rules/clock';
import type { Boost } from './abilityEffects/effect';
import { inParts } from './abilityEffects/effect';
import { applyHealing } from './abilityEffects/healing/overTime';
import type { Ability } from './schema';

/* Placeholder numbers, to be tuned by playing. The words below are made from them. */
export const STRONG_SCALE = 1.4;
export const THREADED = { durationMs: 5000, share: 1.2 };
const GUARDED_SHARE = 1;
export const SWIFT_PACE = 0.5;
export const BRANCHES = 2;
const BRANCH_SCALE = 0.5;

export const percent = (share: number) => `${Math.round(share * 100)}%`;

/** What each weave does to the next spell, in full, for whoever hovers the held one. */
export const WEAVE_TEXT: Record<Weave, string> = {
  threaded: `Next non-heal over time spell is converted to a HoT for ${percent(THREADED.share)} over ${THREADED.durationMs / 1000} s`,
  swift: 'Next cast is twice as fast',
  strong: `Next heal is ${percent(STRONG_SCALE - 1)} more effective`,
  guarded: 'Next heal turns all overhealing into a shield',
  branching: `Next instant heal also reaches ${BRANCHES} hurt allies at ${percent(BRANCH_SCALE)}`,
};

/** The same in a few words, for tooltips and to read at a glance during a fight. */
export const WEAVE_SHORT: Record<Weave, string> = {
  threaded: 'Next non-instant heal becomes a heal over time',
  swift: 'Next heal casts faster',
  strong: `Next heal +${percent(STRONG_SCALE - 1)} more effective`,
  guarded: 'Next heal converts overheal into a shield',
  branching: 'Next instant heal affects additional targets',
};

const heldBy = (unit: Unit) => unit.effects.find((effect) => effect.kind === 'weave');

/** The held weave, if this ability would gain from it. */
export function weaveFor(unit: Unit, ability: Ability): Weave | undefined {
  const held = heldBy(unit)?.weave;
  return ability.weave && held && !ability.weave.ignores.includes(held) ? held : undefined;
}

/** Uses up the held weave, whether or not the ability can do anything with it. */
export function takeWeave(
  context: Context<CombatState>,
  unit: Unit,
  ability: Ability,
): Weave | undefined {
  const weave = weaveFor(unit, ability);
  const held = heldBy(unit);
  if (ability.weave && held) {
    consume(context, unit, held);
  }
  return weave;
}

export function leaveWeave(context: Context<CombatState>, unit: Unit, ability: Ability): void {
  const weave = ability.weave?.leaves;
  if (weave) {
    const setup = { id: ability.id, kind: 'weave' as const, sourceId: unit.id, amount: 0 };
    applyEffect(context, unit.id, { ...setup, weave });
  }
}

export function boostOf(weave: Weave | undefined): Boost | undefined {
  switch (weave) {
    case 'strong':
      return { scale: STRONG_SCALE };
    case 'threaded':
      return { overTime: THREADED };
    case 'guarded':
      return { spareShare: GUARDED_SHARE };
    default:
      return undefined;
  }
}

/** The further allies a branching weave carries an instant spell on one ally to, most hurt first. */
export function branchesOf(
  context: Context<CombatState>,
  weave: Weave | undefined,
  ability: Ability,
  { sourceId, targetId }: { sourceId: string; targetId: string },
): { units: Unit[]; boost: Boost } {
  const boost = { scale: BRANCH_SCALE };
  if (weave !== 'branching' || ability.target !== 'ally' || ability.castMs > 0) {
    return { units: [], boost };
  }
  const { units } = context.state;
  const share = (unit: Unit) => unit.health / unit.maxHealth;
  const hurt = Object.values(units)
    .filter(
      (unit) =>
        unit.team === units[sourceId]!.team &&
        unit.id !== targetId &&
        isAlive(unit) &&
        share(unit) < 1,
    )
    .sort((one, other) => share(one) - share(other));
  return { units: hurt.slice(0, BRANCHES), boost };
}

/**
 * A channel cannot arrive over time without its ticks replacing one another, so
 * a threaded one leaves the extra share behind as a heal over time.
 */
export function threadChannel(
  context: Context<CombatState>,
  weave: Weave | undefined,
  ability: Ability,
  sourceId: string,
): void {
  if (weave !== 'threaded' || !ability.channel) {
    return;
  }
  const ticks = ability.castMs / ability.channel.tickMs;
  const healed = ability.effects.reduce(
    (total, effect) => total + (effect.type === 'heal' ? effect.amount * ticks : 0),
    0,
  );
  const { durationMs, share } = THREADED;
  const amounts = inParts(Math.round(healed * (share - 1)), durationMs / 1000 + 1);
  const { units } = context.state;
  for (const unit of Object.values(units)) {
    if (unit.team === units[sourceId]!.team && isAlive(unit)) {
      const target = { effectId: ability.id, sourceId, targetId: unit.id };
      applyHealing(context, target, { amounts, everyMs: 1000, durationMs, onCast: true });
    }
  }
}
