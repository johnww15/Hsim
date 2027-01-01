import { useState } from 'react';
import type { Direction } from '../../../../rules/combat';
import type { Position } from '../../../../rules/units';

/** A push against the edge of the grid. The count tells one push from the next. */
export interface Bump {
  direction: Direction;
  count: number;
}

interface Motion {
  at: Position;
  bumps: number;
  /** Goes up with each movement, so its animation starts afresh. */
  count: number;
  /** The class that animates the marker, if it has moved at all. */
  name: string;
  /** The square just left, if the player stepped from it. */
  from: Position | null;
}

/** How the marker should move, worked out from where it was last drawn. */
export function useMarkerMotion(position: Position, bump: Bump | null | undefined) {
  const bumps = bump?.count ?? 0;
  const [motion, setMotion] = useState<Motion>({
    at: position,
    bumps,
    count: 0,
    name: '',
    from: null,
  });
  const { at } = motion;

  if (at.x !== position.x || at.y !== position.y) {
    // A jump of more than one square is a new round, not a step.
    const stepped = Math.abs(at.x - position.x) + Math.abs(at.y - position.y) === 1;
    setMotion({
      at: position,
      bumps,
      count: motion.count + 1,
      name: stepped ? (at.y === position.y ? 'stretch-x' : 'stretch-y') : '',
      from: stepped ? at : null,
    });
  } else if (bumps !== motion.bumps) {
    setMotion({
      ...motion,
      bumps,
      count: motion.count + 1,
      name: bump ? `bump-${bump.direction}` : '',
      from: null,
    });
  }
  return motion;
}
