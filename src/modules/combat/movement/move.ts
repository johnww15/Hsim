import { isAlive } from '../../entities';
import type { Context } from '../../simulation';
import { cancelCast } from '../resolve';
import type { CombatState } from '../types/state';

const STEPS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
} as const;

export type Direction = keyof typeof STEPS;
export const DIRECTIONS = Object.keys(STEPS) as Direction[];

/**
 * Steps one square, stopping at the edge of the grid. A step interrupts a cast
 * that stops on movement; pushing against the edge does not.
 */
export function move(context: Context<CombatState>, unitId: string, direction: Direction): void {
  const unit = context.state.units[unitId];
  if (!unit || !isAlive(unit)) {
    return;
  }
  const within = (value: number) => Math.min(Math.max(value, 0), context.state.gridSize - 1);
  const x = within(unit.position.x + STEPS[direction].x);
  const y = within(unit.position.y + STEPS[direction].y);
  if (x === unit.position.x && y === unit.position.y) {
    return;
  }
  unit.position = { x, y };
  if (unit.casting?.stopsOnMove) {
    cancelCast(context, unit);
  }
  context.state.events.push({ type: 'moved', time: context.now, sourceId: unitId, x, y });
}
