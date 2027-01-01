import type { Severity, Threat } from '@/rules/fight';

const LABELS: Record<Threat, string> = {
  tank: 'Hits the tank',
  single: 'Hits one player',
  several: 'Hits several players',
  everyone: 'Hits everyone',
  overTime: 'Damage over time',
  absorb: 'Healing absorb',
  soak: 'A pool to stand in',
  avoid: 'A pool to stay out of',
};

/** A downward arrow with its top centred on the point. `scale` sets its thickness. */
const arrow = (x: number, y: number, height: number, scale = 1) => {
  const head = 3.5 * scale;
  return `M${x - 0.9 * scale} ${y}h${1.8 * scale}v${height - head}h${1.7 * scale}L${x} ${y + height}l${-2.6 * scale} ${-head}h${1.7 * scale}z`;
};

/** Drawn inside a circle 24 across. */
const SHAPES: Record<Threat, string> = {
  single: arrow(12, 4, 16, 1.8),
  // A shield.
  tank: 'M4 4h16v7.5c0 5.5-3.5 8.5-8 10.5-4.5-2-8-5-8-10.5z',
  several: [6.5, 12, 17.5].map((x) => arrow(x, 6, 12)).join(''),
  // An explosion.
  everyone:
    'M12 0.5L13.6 8.1L20.1 3.9L15.9 10.4L23.5 12L15.9 13.6L20.1 20.1L13.6 15.9L12 23.5L10.4 15.9L3.9 20.1L8.1 13.6L0.5 12L8.1 10.4L3.9 3.9L10.4 8.1z',
  // A drop.
  overTime: 'M12 4c3 4.5 6 7.5 6 10.5a6 6 0 0 1-12 0C6 11.5 9 8.5 12 4z',
  // A healing cross with its middle eaten out.
  absorb: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6zM9.5 9.5v5h5v-5z',
  // Shaped as on the grid: a ring to stand in, and a solid circle to leave.
  soak: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16zM12 9a3 3 0 1 1 0 6a3 3 0 1 1 0-6z',
  avoid: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16z',
};

/** Shrinks a shape about the centre, to leave room for the ring. */
const INSIDE_RING = 'translate(12 12) scale(0.7) translate(-12 -12)';

/** The shape says what kind of harm it is, and the ring round it how hard. */
export function ThreatIcon({ threat, severity }: { threat: Threat; severity?: Severity }) {
  const label = severity ? `${LABELS[threat]}, ${severity}` : LABELS[threat];
  return (
    <svg
      className={`threat-icon threat-${threat}${severity ? ` severity-${severity}` : ''}`}
      viewBox="0 0 24 24"
      role="img"
      aria-label={label}
    >
      <title>{label}</title>
      <circle
        cx="12"
        cy="12"
        r={severity ? 10.5 : 12}
      />
      <path
        d={SHAPES[threat]}
        transform={severity ? INSIDE_RING : undefined}
      />
    </svg>
  );
}
