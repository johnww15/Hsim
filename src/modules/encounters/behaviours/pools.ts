import type { CombatState, Pool } from '../../combat';
import { GRID_SIZE, type Position } from '../../entities';
import type { Context } from '../../simulation';
import type { Encounter } from '../definitions/schema';

type PoolSetup = NonNullable<Encounter['mechanics'][number]['pool']>;

const same = (a: Position) => (b: Position) => a.x === b.x && a.y === b.y;

/**
 * Picks squares that ask the player to move: a soak pool lands away from where
 * they stand, and a pool to avoid lands on them. Squares already marked are
 * left alone, so one pool never asks for the opposite of another.
 */
function pickSquares(context: Context<CombatState>, healerId: string, pool: PoolSetup): Position[] {
  const at = context.state.units[healerId]!.position;
  const marked = context.state.pools.flatMap((other) => other.squares);
  const free = Array.from({ length: GRID_SIZE * GRID_SIZE }, (_, i) => ({
    x: i % GRID_SIZE,
    y: Math.floor(i / GRID_SIZE),
  })).filter((square) => !marked.some(same(square)));

  const picked: Position[] = [];
  if (pool.kind === 'avoid' && free.some(same(at))) {
    picked.push({ ...at });
  }
  const rest = free.filter((square) => !same(square)(at));
  while (picked.length < pool.squares && rest.length > 0) {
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
    context.state.events.push({ type: 'pool', time: context.now, effectId: id, kind, handled });
    if (!handled) {
      punish();
    }
  });
}
