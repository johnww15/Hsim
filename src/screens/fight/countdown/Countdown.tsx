/** The count, large, over the battlefield. It lets presses through. */
export function Countdown({ count }: { count: number }) {
  return (
    <p
      className="countdown"
      role="status"
    >
      {/* Keyed, so that each number arrives afresh. */}
      <span key={count}>{count === 0 ? 'Start!' : count}</span>
    </p>
  );
}
