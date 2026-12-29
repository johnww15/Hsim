import type { Pool } from '../../../combat';
import { GRID_SIZE, type Position } from '../../../entities';

const POOL_WORDS = { soak: 'soak pool', avoid: 'pool to avoid' };

interface DodgeGridProps {
  position: Position;
  pools: Pool[];
}

/** Where the player's character stands, and the pools around it. The marker stands in for a sprite. */
export function DodgeGrid({ position, pools }: DodgeGridProps) {
  const marked = pools.flatMap((pool) =>
    pool.squares.map(({ x, y }) => `${POOL_WORDS[pool.kind]} at row ${y + 1}, column ${x + 1}`),
  );

  return (
    <div
      className="dodge-grid"
      role="img"
      aria-label={[
        `Your position: row ${position.y + 1}, column ${position.x + 1}`,
        ...marked,
      ].join('. ')}
    >
      {Array.from({ length: GRID_SIZE * GRID_SIZE }, (_, square) => {
        const x = square % GRID_SIZE;
        const y = Math.floor(square / GRID_SIZE);
        const pool = pools.find((entry) => entry.squares.some((at) => at.x === x && at.y === y));
        return (
          <div
            key={square}
            className="dodge-square"
          >
            {pool && <span className={`pool pool-${pool.kind}`} />}
            {x === position.x && y === position.y && <span className="dodge-player" />}
          </div>
        );
      })}
    </div>
  );
}
