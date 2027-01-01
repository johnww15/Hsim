import type { CombatState } from '@/rules/combat';
import type { Unit } from '@/rules/units';
import { Simulation } from '@/rules/clock';
import { createEncounterRules, type FightAction } from '@/rules/fight/encounterRules';
import type { Encounter } from '@/rules/fight/schema';

export const missing = (unit: Unit) => unit.maxHealth - unit.health;
export const fraction = (unit: Unit) => unit.health / unit.maxHealth;
export const has = (unit: Unit, effectId: string) =>
  unit.effects.some((effect) => effect.id === effectId);

export type Choice = [abilityId: string, targetId: string];
type Fight = Simulation<CombatState, FightAction>;
/** What to cast, best first. The first one that can be cast is. */
export type Player = (group: Unit[], simulation: Fight) => Choice[];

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

export const worstFirst = (group: Unit[]) => [...group].sort((a, b) => fraction(a) - fraction(b));

/**
 * Lets an automated player act whenever the healer is free. Without one, nobody moves or casts.
 */
export function play(encounter: Encounter, choose?: Player, seed = 1) {
  const simulation = new Simulation(createEncounterRules(encounter), seed);
  simulation.start();
  while (simulation.status === 'running') {
    // A cast begun mid-walk would only be dropped by the next step.
    const walking = choose !== undefined && stepAround(simulation);
    const { casting, gcdEndsAt } = simulation.state.units.healer!;
    if (choose && !walking && !casting && simulation.now >= gcdEndsAt) {
      const group = Object.values(simulation.state.units).filter(
        (unit) => unit.team === 'group' && unit.health > 0,
      );
      for (const [abilityId, targetId] of choose(group, simulation)) {
        simulation.dispatch({ type: 'cast', abilityId, targetId });
        const healer = simulation.state.units.healer!;
        if (healer.casting || healer.gcdEndsAt > simulation.now) {
          break;
        }
      }
    }
    simulation.advance(100);
  }
  return simulation;
}
