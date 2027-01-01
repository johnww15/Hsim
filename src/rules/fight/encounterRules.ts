import { performEffect, springCharges, startCast } from '@/rules/casting';
import {
  applyEffect,
  move,
  startingResources,
  tickResources,
  type CombatState,
  type Direction,
} from '@/rules/combat';
import { createUnit, isAlive } from '@/rules/units';
import type { Context, Rules } from '@/rules/clock';
import type { Encounter } from './schema';
import { startPool } from './mechanics/pools';

export type FightAction =
  { type: 'cast'; abilityId: string; targetId: string } | { type: 'move'; direction: Direction };

/** Ends the fight if this moment decided it. A loss takes precedence over a win. */
function checkOutcome(context: Context<CombatState>, encounter: Encounter): void {
  const units = Object.values(context.state.units);
  const lost = encounter.mustSurvive.some((id) => context.state.units[id]?.health === 0);
  if (lost) {
    context.end('failed');
  } else if (units.every((unit) => unit.team !== 'enemy' || !isAlive(unit))) {
    context.end('completed');
  }
}

type Mechanic = Encounter['mechanics'][number];

/** Who this use of a mechanic lands on. The dead lose their turn to the next. */
function targetsOf(
  context: Context<CombatState>,
  entry: Mechanic,
  turn: number,
  lastIds: readonly string[],
): string[] {
  const alive = (id: string) => isAlive(context.state.units[id]!);
  if (entry.pick === 'all') {
    return entry.targetIds.filter(alive);
  }
  if (entry.pick === 'random' || entry.pick === 'randomNoRepeat') {
    let choices = entry.targetIds.filter(alive);
    // The last one alive has nobody to share it with.
    if (entry.pick === 'randomNoRepeat' && choices.length > 1) {
      choices = choices.filter((id) => !lastIds.includes(id));
    }
    return choices.length === 0 ? [] : [choices[Math.floor(context.random() * choices.length)]!];
  }
  const start = turn % entry.targetIds.length;
  const order = [...entry.targetIds.slice(start), ...entry.targetIds.slice(0, start)];
  return order.filter(alive).slice(0, 1);
}

function hit(context: Context<CombatState>, entry: Mechanic, targetIds: string[]): void {
  const { id: effectId, sourceId } = entry;
  for (const targetId of targetIds) {
    if (!isAlive(context.state.units[targetId]!)) {
      continue;
    }
    for (const effect of entry.effects) {
      performEffect(context, effect, { effectId, sourceId, targetId });
    }
  }
}

/** Targets are chosen once, as the burst starts. */
function startBurst(context: Context<CombatState>, entry: Mechanic, targetIds: string[]): void {
  const { durationMs, hitEveryMs } = entry.burst!;
  hit(context, entry, targetIds);
  for (let after = hitEveryMs; after < durationMs; after += hitEveryMs) {
    context.schedule(after, () => hit(context, entry, targetIds));
  }
}

function scheduleMechanic(
  context: Context<CombatState>,
  entry: Mechanic,
  turn: number,
  healerId: string,
  lastIds: readonly string[] = [],
): void {
  const { firstMs, everyMs, jitterMs = 0 } = entry;
  // Measured from the usual time, so early and late uses do not add up.
  const shift = jitterMs === 0 ? 0 : Math.round((context.random() * 2 - 1) * jitterMs);
  // A pool appears its warning time before it lands.
  const warnMs = entry.pool?.warnMs ?? 0;
  context.schedule(firstMs + turn * everyMs + shift - warnMs - context.now, () => {
    const source = context.state.units[entry.sourceId];
    if (!source || !isAlive(source)) {
      return;
    }
    const targetIds = targetsOf(context, entry, turn, lastIds);
    if (entry.burst) {
      startBurst(context, entry, targetIds);
    } else if (entry.pool) {
      startPool(context, entry.id, entry.pool, healerId, () => hit(context, entry, targetIds));
    } else {
      hit(context, entry, targetIds);
    }
    scheduleMechanic(context, entry, turn + 1, healerId, targetIds);
  });
}

/** Scheduled before the mechanics, so a hit due at the same moment is already enraged. */
function scheduleEnrage(context: Context<CombatState>, { enrage }: Encounter): void {
  if (!enrage) {
    return;
  }
  context.schedule(enrage.afterMs, () => {
    for (const unit of Object.values(context.state.units)) {
      if (unit.team !== 'enemy') {
        continue;
      }
      applyEffect(context, unit.id, {
        id: 'enrage',
        kind: 'buff',
        sourceId: unit.id,
        amount: 0,
        modifier: { stat: 'damageDealt', multiplier: enrage.damageMultiplier },
      });
    }
    context.state.enraged = true;
    context.state.events.push({ type: 'enraged', time: context.now });
  });
}

/** Once a second, whatever each unit's resources do by themselves. */
function scheduleResources(context: Context<CombatState>): void {
  context.schedule(1000, () => {
    tickResources(context);
    scheduleResources(context);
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
      units: Object.fromEntries(
        encounter.units.map((setup) => {
          const unit = createUnit(setup, encounter.gridSize);
          unit.resources = startingResources(setup.resources);
          return [unit.id, unit];
        }),
      ),
      events: [],
      reacted: 0,
      enraged: false,
      pools: [],
      gridSize: encounter.gridSize,
    }),
    start(context) {
      scheduleEnrage(context, encounter);
      scheduleResources(context);
      for (const entry of encounter.mechanics) {
        scheduleMechanic(context, entry, 0, encounter.healerId);
      }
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
      springCharges(context);
      checkOutcome(context, encounter);
    },
  };
}
