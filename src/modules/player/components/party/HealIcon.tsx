import type { HealShape } from '../../../encounters';

/** Bars for how much arrives over time, drawn in a box 14 across. */
const BARS: Record<HealShape, string> = {
  falling: 'M2 3h2v9H2zM6 6h2v6H6zM10 9h2v3h-2z',
  rising: 'M2 9h2v3H2zM6 6h2v6H6zM10 3h2v9h-2z',
  level: 'M2 6h2v6H2zM6 6h2v6H6zM10 6h2v6h-2z',
  long: 'M2 9h10v3H2z',
};

export function HealIcon({ shape }: { shape: HealShape }) {
  return (
    <svg
      className="heal-icon"
      viewBox="0 0 14 14"
      aria-hidden="true"
    >
      <path d={BARS[shape]} />
    </svg>
  );
}
