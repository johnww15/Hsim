import type { Pool } from '../../../../rules/combat';
import type { CSSProperties } from 'react';
import type { GridSize, Position } from '../../../../rules/units';
import type { Landing } from '../../../controller/snapshot';
import { useMarkerMotion, type Bump } from './useMarkerMotion';

const POOL_WORDS = { soak: 'soak pool', avoid: 'pool to avoid' };

/** The share of a pool's warning still to run, from 1 down to 0. */
const timeLeft = ({ appearedAt, landsAt }: Pool, now: number) =>
  Math.max(0, (landsAt - now) / (landsAt - appearedAt));

const covers = (squares: Position[], { x, y }: Position) =>
  squares.some((at) => at.x === x && at.y === y);

const outcome = ({ handled }: Landing) => (handled ? 'handled' : 'missed');

/** Places something over the grid at a square. */
const at = ({ x, y }: Position) => ({ '--x': x, '--y': y }) as CSSProperties;

interface DodgeGridProps {
  size: GridSize;
  position: Position;
  pools: Pool[];
  now: number;
  landings: Landing[];
  bump?: Bump | null;
}

/** Where the player's character stands, and the pools around it. The marker stands in for a sprite. */
export function DodgeGrid({ size, position, pools, now, landings, bump }: DodgeGridProps) {
  const motion = useMarkerMotion(position, bump);
  const marked = pools.flatMap((pool) =>
    pool.squares.map(({ x, y }) => `${POOL_WORDS[pool.kind]} at row ${y + 1}, column ${x + 1}`),
  );
  const soakMissed = landings.some((landing) => landing.kind === 'soak' && !landing.handled);
  const caught = landings.some((landing) => landing.kind === 'avoid' && !landing.handled);

  return (
    <div
      className={soakMissed ? 'dodge-grid dodge-shake' : 'dodge-grid'}
      data-tour="grid"
      style={{ '--grid-size': size } as CSSProperties}
      role="img"
      aria-label={[
        `Your position: row ${position.y + 1}, column ${position.x + 1}`,
        ...marked,
      ].join('. ')}
    >
      {Array.from({ length: size * size }, (_, square) => {
        const here = { x: square % size, y: Math.floor(square / size) };
        const pool = pools.find((entry) => covers(entry.squares, here));
        const occupied = here.x === position.x && here.y === position.y;
        return (
          <div
            key={square}
            className={occupied ? 'dodge-square dodge-here' : 'dodge-square'}
          >
            {pool && (
              <span
                className={`pool pool-${pool.kind}${occupied ? ' pool-held' : ''}`}
                style={{ '--left': timeLeft(pool, now) } as CSSProperties}
              />
            )}
          </div>
        );
      })}
      {landings.flatMap((landing) =>
        landing.squares.map((square) => (
          <span
            key={`${landing.effectId}-${landing.time}-${square.x}-${square.y}`}
            className={`dodge-at landing landing-${landing.kind}-${outcome(landing)}`}
            style={at(square)}
          />
        )),
      )}
      {motion.from && (
        <span
          key={motion.count}
          className="dodge-at dodge-trail"
          style={at(motion.from)}
        />
      )}
      <span
        className="dodge-at dodge-marker"
        style={at(position)}
      >
        <span className={caught ? 'dodge-hit' : undefined}>
          <span
            key={motion.count}
            className={`dodge-player ${motion.name}`.trim()}
          />
        </span>
      </span>
    </div>
  );
}
