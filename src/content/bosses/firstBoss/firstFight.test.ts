import { describe, expect, it } from 'vitest';
import type { CombatState } from '../../../rules/combat';
import type { Unit } from '../../../rules/units';
import { Simulation } from '../../../rules/clock';
import { createEncounterRules, type FightAction } from '../../../rules/fight/encounterRules';
import { firstFight } from '.';

const missing = (unit: Unit) => unit.maxHealth - unit.health;
const fraction = (unit: Unit) => unit.health / unit.maxHealth;
const has = (unit: Unit, effectId: string) => unit.effects.some((effect) => effect.id === effectId);

type Choice = [abilityId: string, targetId: string] | null;
type Fight = Simulation<CombatState, FightAction>;
type Player = (group: Unit[], simulation: Fight) => Choice;

/** Time left over for the walk after finishing a cast. */
const WALK_MS = 500;

/**
 * One step towards a soak pool, or off a pool to avoid, once any cast that fits is done. Returns
 * whether it stepped.
 */
function stepAround(simulation: Fight): boolean {
  const { position, casting } = simulation.state.units.healer!;
  const { pools, gridSize } = simulation.state;
  if (casting && pools.every((pool) => casting.endsAt + WALK_MS <= pool.landsAt)) {
    return false;
  }
  const on = (x: number, y: number) => (at: { x: number; y: number }) => at.x === x && at.y === y;
  const bad = pools.flatMap((pool) => (pool.kind === 'avoid' ? pool.squares : []));
  const soak = pools.find((pool) => pool.kind === 'soak')?.squares[0];
  const goal =
    soak ??
    (bad.some(on(position.x, position.y))
      ? Array.from({ length: gridSize * gridSize }, (_, i) => ({
          x: i % gridSize,
          y: Math.floor(i / gridSize),
        }))
          .filter((square) => !bad.some(on(square.x, square.y)))
          .sort(
            (a, b) =>
              Math.abs(a.x - position.x) +
              Math.abs(a.y - position.y) -
              Math.abs(b.x - position.x) -
              Math.abs(b.y - position.y),
          )[0]
      : undefined);
  if (!goal || (goal.x === position.x && goal.y === position.y)) {
    return false;
  }
  const direction =
    goal.x < position.x
      ? 'left'
      : goal.x > position.x
        ? 'right'
        : goal.y < position.y
          ? 'up'
          : 'down';
  simulation.dispatch({ type: 'move', direction });
  return true;
}

/** Lets an automated player act whenever the healer is free. */
function play(choose: Player, seed = 1) {
  const simulation = new Simulation(createEncounterRules(firstFight), seed);
  simulation.start();
  while (simulation.status === 'running') {
    const units = Object.values(simulation.state.units);
    const healer = simulation.state.units.healer!;
    const group = units.filter((unit) => unit.team === 'group' && unit.health > 0);
    // A cast begun mid-walk would only be dropped by the next step.
    const walking = choose !== idle && stepAround(simulation);
    const free = !walking && !healer.casting && simulation.now >= healer.gcdEndsAt;
    const choice = free ? choose(group, simulation) : null;
    if (choice) {
      const [abilityId, targetId] = choice;
      simulation.dispatch({ type: 'cast', abilityId, targetId });
    }
    simulation.advance(100);
  }
  return simulation;
}

const mostHurt = (group: Unit[]) => [...group].sort((a, b) => fraction(a) - fraction(b))[0]!;

const idle: Player = () => null;

/** Whether a pool will ask for a step soon, which would cut a channel short. */
const poolDue = (now: number, withinMs: number) =>
  firstFight.mechanics.some(({ pool, firstMs, everyMs }) => {
    if (!pool) {
      return false;
    }
    const next = firstMs + Math.max(0, Math.ceil((now - firstMs) / everyMs)) * everyMs;
    return next - pool.warnMs < now + withinMs;
  });

/** Uses every ability for its purpose, and knows when the heavy tank blow comes. */
const wholeKit: Player = (group, simulation) => {
  const healer = simulation.state.units.healer!;
  const tank = simulation.state.units.tank!;
  const crush = firstFight.mechanics.find((entry) => entry.id === 'crush')!;
  const sinceFirst = simulation.now - crush.firstMs;
  const crushIn =
    sinceFirst <= 0 ? -sinceFirst : (crush.everyMs - (sinceFirst % crush.everyMs)) % crush.everyMs;
  const worst = mostHurt(group);
  const radianceReady = (healer.cooldowns.radiance ?? 0) <= simulation.now;
  if (
    radianceReady &&
    !poolDue(simulation.now, 6000) &&
    group.filter((unit) => missing(unit) >= 1500).length >= 4
  ) {
    return ['radiance', healer.id];
  }

  if (fraction(worst) < 0.35) {
    const mendReady = (healer.cooldowns.mend ?? 0) <= simulation.now;
    return [mendReady ? 'mend' : 'quickHeal', worst.id];
  }
  if (crushIn <= 2000 && !has(tank, 'shield')) {
    return ['shield', tank.id];
  }
  if (group.filter((unit) => missing(unit) >= 1200).length >= 4) {
    return ['groupHeal', healer.id];
  }
  const soothe = group.find(
    (unit) => (unit === tank || has(unit, 'venom')) && !has(unit, 'soothe') && missing(unit) > 1000,
  );
  if (soothe) {
    return ['soothe', soothe.id];
  }
  return missing(worst) >= 2600 ? ['heal', worst.id] : null;
};

describe('first fight', () => {
  it('is lost quickly without healing', () => {
    const simulation = play(idle);

    expect(simulation.status).toBe('failed');
    expect(simulation.now).toBeLessThan(25_000);
  });

  // Surprises differ with the seed, so no run of luck may make it unwinnable.
  it('can be won by using the whole kit, whatever the surprises', () => {
    const lost = Array.from({ length: 50 }, (_, seed) => seed).filter(
      (seed) => play(wholeKit, seed).status !== 'completed',
    );

    expect(lost).toEqual([]);
  });
});
