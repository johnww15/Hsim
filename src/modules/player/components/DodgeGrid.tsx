/**
 * Where the player's character will stand. Nothing moves yet, and the marker
 * stands in for a sprite.
 */
export function DodgeGrid() {
  return (
    <div className="dodge-grid" role="img" aria-label="Your position">
      {Array.from({ length: 9 }, (_, square) => (
        <div key={square} className="dodge-square">
          {square === 4 && <span className="dodge-player" />}
        </div>
      ))}
    </div>
  );
}
