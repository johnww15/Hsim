import type { CombatState, Pool } from '@/rules/combat';
import type { Position } from '@/rules/units';
import type { Context } from '@/rules/clock';
import type { Encounter } from '@/rules/fight/schema';

type PoolSetup = NonNullable<Encounter['mechanics'][number]['pool']>;

/** A soak pool lands within this many steps, so a large grid does not put it out of reach. */
const SOAK_REACH = 4;

/** The smallest grid's area. A pool to avoid is written for it and grows with larger ones. */
const BASE_AREA = 9;

/** How often a pool to avoid lands on the player. The rest of the time it misses them. */
const AIMED_CHANCE = 0.5;

const stepsBetween = (a: Position, b: Position) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

const same = (a: Position) => (b: Position) => a.x === b.x && a.y === b.y;

/**
 * Picks the squares of a pool. A soak pool always lands away from the player; a
 * pool to avoid lands on them only some of the time. Squares already marked are
 * left alone, so one pool never asks for the opposite of another.
 */
function pickSquares(context: Context<CombatState>, healerId: string, pool: PoolSetup): Position[] {
  const at = context.state.units[healerId]!.position;
  const size = context.state.gridSize;
  const marked = context.state.pools.flatMap((other) => other.squares);
  const free = Array.from({ length: size * size }, (_, i) => ({
    x: i % size,
    y: Math.floor(i / size),
  })).filter((square) => !marked.some(same(square)));

  const picked: Position[] = [];
  if (pool.kind === 'avoid' && context.random() < AIMED_CHANCE && free.some(same(at))) {
    picked.push({ ...at });
  }
  const count =
    pool.kind === 'avoid' ? Math.round((pool.squares * size * size) / BASE_AREA) : pool.squares;
  const rest = free.filter(
    (square) =>
      !same(square)(at) && (pool.kind === 'avoid' || stepsBetween(square, at) <= SOAK_REACH),
  );
  while (picked.length < count && rest.length > 0) {
    picked.push(...rest.splice(Math.floor(context.random() * rest.length), 1));
  }
  return picked;
}

/** Puts a pool on the grid, and judges it once its warning is over. */
export function startPool(
  context: Context<CombatState>,
  id: string,
  setup: PoolSetup,
  healerId: string,
  /** What the pool does to those who did not handle it. */
  punish: () => void,
): void {
  const { kind, warnMs } = setup;
  const squares = pickSquares(context, healerId, setup);
  const pool: Pool = { id, kind, squares, appearedAt: context.now, landsAt: context.now + warnMs };
  context.state.pools.push(pool);
  context.schedule(warnMs, () => {
    context.state.pools = context.state.pools.filter((other) => other !== pool);
    const inside = pool.squares.some(same(context.state.units[healerId]!.position));
    const handled = kind === 'soak' ? inside : !inside;
    context.state.events.push({
      type: 'pool',
      time: context.now,
      effectId: id,
      kind,
      squares: pool.squares,
      handled,
    });
    if (!handled) {
      punish();
    }
  });
}
