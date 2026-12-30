/** Drawn in a box 120 across. A broken shield's halves meet along the same jagged line. */
const WHOLE = 'M60 14l38 14v30c0 24-15 39-38 48-23-9-38-24-38-48V28z';
const LEFT_HALF = 'M60 14 22 28v30c0 24 15 39 38 48l-7-24 12-17-13-20z';
const RIGHT_HALF = 'M60 14l38 14v30c0 24-15 39-38 48l-7-24 12-17-13-20z';

const RAYS = Array.from({ length: 12 }, (_, i) => i * 30);

/**
 * The result in large letters under a shield: whole and shining for a win, split for a loss. The
 * picture only dresses the heading, so it is hidden from screen readers.
 */
export function OutcomeBanner({ won }: { won: boolean }) {
  return (
    <div className={`outcome-banner ${won ? 'outcome-won' : 'outcome-lost'}`}>
      <svg
        className="outcome-emblem"
        viewBox="0 0 120 120"
        aria-hidden="true"
      >
        {won && (
          <g className="outcome-rays">
            {RAYS.map((angle) => (
              <path
                key={angle}
                d="M60 60 54 0h12z"
                transform={`rotate(${String(angle)} 60 60)`}
              />
            ))}
          </g>
        )}
        <g className="outcome-shield">
          {won ? (
            <>
              <path d={WHOLE} />
              {/* The healer's cross, only while the shield holds. */}
              <path
                className="outcome-cross"
                d="M52 38h16v14h14v16H68v14H52V68H38V52h14z"
              />
            </>
          ) : (
            <>
              <path
                className="outcome-left"
                d={LEFT_HALF}
              />
              <path
                className="outcome-right"
                d={RIGHT_HALF}
              />
            </>
          )}
        </g>
      </svg>
      <h2 className="outcome-title">{won ? 'Victory' : 'Defeat'}</h2>
    </div>
  );
}
