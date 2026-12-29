import { GRID_SIZE, type Position } from '../../entities';

/** Where the player's character stands. The marker stands in for a sprite. */
export function DodgeGrid({ position }: { position: Position }) {
  const player = position.y * GRID_SIZE + position.x;

  return (
    <div
      className="dodge-grid"
      role="img"
      aria-label={`Your position: row ${position.y + 1}, column ${position.x + 1}`}
    >
      {Array.from({ length: GRID_SIZE * GRID_SIZE }, (_, square) => (
        <div key={square} className="dodge-square">
          {square === player && <span className="dodge-player" />}
        </div>
      ))}
    </div>
  );
}
