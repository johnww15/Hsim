import { useState } from 'react';
import type { Direction } from '../../../../rules/combat';
import type { FightController, FightSnapshot } from '../../../controller/fightController';
import type { Bump } from './useMarkerMotion';

/** Moves the player, and notes a push against the edge so the screen can show it was heard. */
export function useMove(controller: FightController, snapshot: FightSnapshot) {
  const [bump, setBump] = useState<Bump | null>(null);

  function move(direction: Direction) {
    const { status, replaying, encounter, units } = snapshot;
    const { x, y } = units[encounter.healerId]!.position;
    const last = encounter.gridSize - 1;
    const atEdge = { up: y === 0, down: y === last, left: x === 0, right: x === last };
    if (status === 'running' && !replaying && !encounter.noGrid && atEdge[direction]) {
      setBump((previous) => ({ direction, count: (previous?.count ?? 0) + 1 }));
    }
    controller.move(direction);
  }

  return { move, bump };
}
