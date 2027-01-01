import { describe, expect, it } from 'vitest';
import type { Direction } from '@/rules/combat';
import type { GridSize } from '@/rules/units';
import { Simulation } from '@/rules/clock';
import { createEncounterRules } from '@/rules/fight/encounterRules';
import { strike, testEncounter } from '@/rules/fight/testing/testEncounter';

function fight(kind: 'soak' | 'avoid', seed = 1, gridSize: GridSize = 3) {
  const mechanic = {
    ...strike('boss', 'healer', 10_000, 50),
    firstMs: 3000,
    pool: { kind, warnMs: 2000, squares: kind === 'soak' ? 1 : 3 },
  };
  const rules = createEncounterRules({ ...testEncounter, gridSize, mechanics: [mechanic] });
  const simulation = new Simulation(rules, seed);
  simulation.start();
  simulation.advance(1000);
  return simulation;
}

type Fight = ReturnType<typeof fight>;
const healer = (simulation: Fight) => simulation.state.units.healer!;

function walkTo(simulation: Fight, x: number, y: number) {
  const step = (direction: Direction) => simulation.dispatch({ type: 'move', direction });
  while (healer(simulation).position.x !== x) {
    step(healer(simulation).position.x > x ? 'left' : 'right');
  }
  while (healer(simulation).position.y !== y) {
    step(healer(simulation).position.y > y ? 'up' : 'down');
  }
}

describe('soak pool', () => {
  it('appears away from the player, its warning ahead of landing', () => {
    const [pool] = fight('soak').state.pools;

    expect(pool).toMatchObject({ kind: 'soak', appearedAt: 1000, landsAt: 3000 });
    expect(pool!.squares).toHaveLength(1);
    expect(pool!.squares[0]).not.toEqual({ x: 1, y: 1 });
  });

  it('hurts unless the player is in it as it lands', () => {
    const missed = fight('soak');
    missed.advance(2000);
    expect(healer(missed).health).toBe(450);
    expect(missed.state.pools).toEqual([]);

    const soaked = fight('soak');
    const { x, y } = soaked.state.pools[0]!.squares[0]!;
    walkTo(soaked, x, y);
    soaked.advance(2000);
    expect(healer(soaked).health).toBe(500);
  });
});

describe('pool to avoid', () => {
  const underPlayer = (simulation: Fight) =>
    simulation.state.pools[0]!.squares.some(({ x, y }) => x === 1 && y === 1);
  const seeds = Array.from({ length: 200 }, (_, i) => i + 1);
  const aimed = seeds.find((seed) => underPlayer(fight('avoid', seed)))!;

  it('lands on the player about half the time', () => {
    const times = seeds.filter((seed) => underPlayer(fight('avoid', seed))).length;
    expect(times).toBeGreaterThan(seeds.length * 0.4);
    expect(times).toBeLessThan(seeds.length * 0.6);
  });

  it('hurts only a player left inside it', () => {
    const stayed = fight('avoid', aimed);
    stayed.advance(2000);
    expect(healer(stayed).health).toBe(450);

    const moved = fight('avoid', aimed);
    const bad = moved.state.pools[0]!.squares;
    const all = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => ({ x: i % 3, y: Math.floor(i / 3) }));
    const safe = all.find((square) => !bad.some((b) => b.x === square.x && b.y === square.y))!;
    walkTo(moved, safe.x, safe.y);
    moved.advance(2000);
    expect(healer(moved).health).toBe(500);
    expect(moved.state.events.at(-1)).toMatchObject({ type: 'pool', handled: true });
  });
});

describe('a larger grid', () => {
  it('covers the same share of squares with a pool to avoid', () => {
    expect(fight('avoid', 1, 3).state.pools[0]!.squares).toHaveLength(3);
    expect(fight('avoid', 1, 5).state.pools[0]!.squares).toHaveLength(8);
    expect(fight('avoid', 1, 7).state.pools[0]!.squares).toHaveLength(16);
  });

  it('keeps a soak pool within four steps of the player', () => {
    for (let seed = 1; seed <= 50; seed += 1) {
      const { x, y } = fight('soak', seed, 7).state.pools[0]!.squares[0]!;
      const steps = Math.abs(x - 3) + Math.abs(y - 3);
      expect(steps).toBeGreaterThan(0);
      expect(steps).toBeLessThanOrEqual(4);
    }
  });
});
