import { startCast } from '../../abilities';
import { applyEffect, damage, move, type CombatState, type Direction } from '../../combat';
import { createUnit, isAlive } from '../../entities';
import type { Context, Rules } from '../../simulation';
import type { Encounter } from '../definitions/schema';

export type FightAction =
  | { type: 'cast'; abilityId: string; targetId: string }
  | { type: 'move'; direction: Direction };

/** Ends the fight if this moment decided it. A loss takes precedence over a win. */
function checkOutcome(context: Context<CombatState>, encounter: Encounter): void {
  const units = Object.values(context.state.units);
  const lost = encounter.mustSurvive.some((id) => context.state.units[id]?.health === 0);
  if (lost) context.end('failed');
  else if (units.every((unit) => unit.team !== 'enemy' || !isAlive(unit))) context.end('completed');
}

/** Damage from an attack or debuff, raised if an enraged enemy deals it. */
function hurt(
  context: Context<CombatState>,
  encounter: Encounter,
  sourceId: string,
  targetId: string,
  amount: number,
): void {
  const boosted = context.state.enraged && context.state.units[sourceId]?.team === 'enemy';
  const multiplier = boosted ? (encounter.enrage?.damageMultiplier ?? 1) : 1;
  damage(context, sourceId, targetId, amount * multiplier);
}

type Scripted = NonNullable<Encounter['script']>[number];

/** Who this use of a scripted attack lands on. The dead lose their turn to the next. */
function targetsOf(context: Context<CombatState>, entry: Scripted, turn: number): string[] {
  const alive = (id: string) => isAlive(context.state.units[id]!);
  if (entry.pick === 'all') return entry.targetIds.filter(alive);
  if (entry.pick === 'random') {
    const living = entry.targetIds.filter(alive);
    return living.length === 0 ? [] : [living[Math.floor(context.random() * living.length)]!];
  }
  const start = turn % entry.targetIds.length;
  const order = [...entry.targetIds.slice(start), ...entry.targetIds.slice(0, start)];
  return order.filter(alive).slice(0, 1);
}

function scheduleScripted(
  context: Context<CombatState>,
  encounter: Encounter,
  entry: Scripted,
  turn: number,
): void {
  const { firstMs, everyMs, jitterMs = 0 } = entry;
  // Measured from the usual time, so early and late uses do not add up.
  const shift = jitterMs === 0 ? 0 : Math.round((context.random() * 2 - 1) * jitterMs);
  context.schedule(firstMs + turn * everyMs + shift - context.now, () => {
    const source = context.state.units[entry.sourceId];
    if (!source || !isAlive(source)) return;
    const { sourceId, hit, debuff } = entry;
    for (const targetId of targetsOf(context, entry, turn)) {
      if (hit !== undefined) hurt(context, encounter, sourceId, targetId, hit);
      if (!debuff) continue;
      const { amount, everyMs, durationMs } = debuff;
      const run = (tickAmount: number) =>
        hurt(context, encounter, sourceId, targetId, tickAmount);
      applyEffect(context, targetId, {
        id: entry.id,
        kind: 'damageOverTime',
        sourceId,
        amount: amount * (durationMs / everyMs),
        durationMs,
        ticks: { everyMs, run },
      });
    }
    scheduleScripted(context, encounter, entry, turn + 1);
  });
}

function scheduleAttack(
  context: Context<CombatState>,
  encounter: Encounter,
  attack: Encounter['attacks'][number],
): void {
  context.schedule(attack.everyMs, () => {
    const source = context.state.units[attack.sourceId];
    if (!source || !isAlive(source)) return;
    hurt(context, encounter, attack.sourceId, attack.targetId, attack.amount);
    scheduleAttack(context, encounter, attack);
  });
}

/** Scheduled before the attacks, so a hit due at the same moment is already enraged. */
function scheduleEnrage(context: Context<CombatState>, { enrage }: Encounter): void {
  if (!enrage) return;
  context.schedule(enrage.afterMs, () => {
    context.state.enraged = true;
    context.state.events.push({ type: 'enraged', time: context.now });
  });
}

function scheduleManaRegen(context: Context<CombatState>): void {
  context.schedule(1000, () => {
    for (const unit of Object.values(context.state.units)) {
      if (isAlive(unit)) unit.mana = Math.min(unit.maxMana, unit.mana + unit.manaPerSecond);
    }
    scheduleManaRegen(context);
  });
}

/** Turns an encounter definition into rules the simulation can run. */
export function createEncounterRules(encounter: Encounter): Rules<CombatState, FightAction> {
  const casting = {
    abilities: new Map(encounter.abilities.map((ability) => [ability.id, ability])),
    gcdMs: encounter.gcdMs,
    queueWindowMs: encounter.queueWindowMs,
  };

  return {
    createState: () => ({
      units: Object.fromEntries(encounter.units.map((unit) => [unit.id, createUnit(unit)])),
      events: [],
      enraged: false,
    }),
    start(context) {
      scheduleEnrage(context, encounter);
      scheduleManaRegen(context);
      for (const attack of encounter.attacks) scheduleAttack(context, encounter, attack);
      for (const entry of encounter.script ?? []) scheduleScripted(context, encounter, entry, 0);
    },
    applyAction(context, action) {
      const sourceId = encounter.healerId;
      if (action.type === 'move') {
        move(context, sourceId, action.direction);
        return;
      }
      const { abilityId, targetId } = action;
      startCast(context, { sourceId, abilityId, targetId }, casting);
    },
    afterEvent(context) {
      checkOutcome(context, encounter);
    },
  };
}
