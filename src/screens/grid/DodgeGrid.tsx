import type { Pool } from '../../rules/combat';
import type { CSSProperties } from 'react';
import type { GridSize, Position } from '../../rules/units';

const POOL_WORDS = { soak: 'soak pool', avoid: 'pool to avoid' };

/** The share of a pool's warning still to run, from 1 down to 0. */
const timeLeft = ({ appearedAt, landsAt }: Pool, now: number) =>
  Math.max(0, (landsAt - now) / (landsAt - appearedAt));

interface DodgeGridProps {
  size: GridSize;
  position: Position;
  pools: Pool[];
  now: number;
}

/** Where the player's character stands, and the pools around it. The marker stands in for a sprite. */
export function DodgeGrid({ size, position, pools, now }: DodgeGridProps) {
  const marked = pools.flatMap((pool) =>
    pool.squares.map(({ x, y }) => `${POOL_WORDS[pool.kind]} at row ${y + 1}, column ${x + 1}`),
  );

  return (
    <div
      className="dodge-grid"
      data-tour="grid"
      style={{ '--grid-size': size } as CSSProperties}
      role="img"
      aria-label={[
        `Your position: row ${position.y + 1}, column ${position.x + 1}`,
        ...marked,
      ].join('. ')}
    >
      {Array.from({ length: size * size }, (_, square) => {
        const x = square % size;
        const y = Math.floor(square / size);
        const pool = pools.find((entry) => entry.squares.some((at) => at.x === x && at.y === y));
        return (
          <div
            key={square}
            className="dodge-square"
          >
            {pool && (
              <span
                className={`pool pool-${pool.kind}`}
                style={{ '--left': timeLeft(pool, now) } as CSSProperties}
              />
            )}
            {x === position.x && y === position.y && <span className="dodge-player" />}
          </div>
        );
      })}
    </div>
  );
}
