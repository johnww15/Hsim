import type { IconName } from '@/content';

/** Drawn in a box 14 across. A hole is drawn against the run of its outline. */
const PATHS: Record<IconName, string> = {
  // Bars for how much arrives over time.
  falling: 'M2 3h2v9H2zM6 6h2v6H6zM10 9h2v3h-2z',
  rising: 'M2 9h2v3H2zM6 6h2v6H6zM10 3h2v9h-2z',
  level: 'M2 6h2v6H2zM6 6h2v6H6zM10 6h2v6h-2z',
  long: 'M2 9h10v3H2z',
  cross: 'M5.5 2h3v3.500H12v3H8.500V12h-3V8.500H2v-3h3.500z',
  bolt: 'M8 1L2.500 8H6l-1 5 6.500-7.500H8z',
  spark: 'M7 1l1.600 4.400L13 7l-4.400 1.600L7 13 5.400 8.600 1 7l4.400-1.600z',
  group:
    'M7 1.500a2.300 2.300 0 1 1 0 4.600a2.300 2.300 0 1 1 0-4.600zM3.500 7.500a2.300 2.300 0 1 1 0 4.600a2.300 2.300 0 1 1 0-4.600zM10.500 7.500a2.300 2.300 0 1 1 0 4.600a2.300 2.300 0 1 1 0-4.600z',
  shield: 'M7 1.500l5 2V7c0 3-2.200 4.800-5 5.500C4.200 11.800 2 10 2 7V3.500z',
  leaf: 'M12 2c0 6-3 9-7 9l-2 2-1-1 2-2c0-5 3-8 8-8z',
  drop: 'M7 1.500c2.500 3.500 4 5.500 4 7.500a4 4 0 0 1-8 0c0-2 1.500-4 4-7.500z',
  sun: 'M7 4a3 3 0 1 1 0 6a3 3 0 1 1 0-6zM6 .5h2V3H6zM6 11h2v2.500H6zM.5 6H3v2H.5zM11 6h2.500v2H11zM2 3.400L3.400 2l1.700 1.700-1.400 1.400zM8.900 10.300l1.400-1.400L12 10.600 10.600 12zM10.600 2L12 3.400l-1.700 1.700-1.400-1.400zM3.700 8.900l1.400 1.400L3.400 12 2 10.600z',
  hourglass: 'M2.500 1.500h9L7 6.800zM7 7.200l4.500 5.300h-9z',
  ripple:
    'M7 1a6 6 0 1 1 0 12a6 6 0 1 1 0-12zM7 3a4 4 0 1 0 0 8a4 4 0 1 0 0-8zM7 5a2 2 0 1 1 0 4a2 2 0 1 1 0-4z',
  chevrons: 'M1.500 3H4l3.500 4L4 11H1.500L5 7zM6.500 3H9l3.500 4L9 11H6.500L10 7z',
  sword:
    'M12.500 1.500v3L7 10 4 7l5.500-5.500zM2.800 7l4.200 4.200-1.200 1.200L4.600 11.200 2.600 13 1 11.400l1.800-2-1.200-1.200z',
  link: 'M5 3.500a3.500 3.500 0 1 1 0 7a3.500 3.500 0 1 1 0-7zM5 5.300a1.700 1.700 0 1 0 0 3.400a1.700 1.700 0 1 0 0-3.400zM9 3.500a3.500 3.500 0 1 1 0 7a3.500 3.500 0 1 1 0-7zM9 5.300a1.700 1.700 0 1 0 0 3.400a1.700 1.700 0 1 0 0-3.400z',
  heart: 'M7 12.500C3 9.500 1 7.500 1 5a3 3 0 0 1 6-1a3 3 0 0 1 6 1c0 2.500-2 4.500-6 7.500z',
  surge: 'M7 1l5 5v2.500l-5-5-5 5V6zM7 6l5 5v2.500l-5-5-5 5V11z',
  equals: 'M2 3.500h10V6H2zM2 8h10v2.500H2z',
  renew: 'M7 2a5 5 0 1 0 5 5H9.800A2.800 2.800 0 1 1 7 4.200V6l4-3-4-3z',
  // A dot, and an arc leaping from it to where it lands next.
  bounce:
    'M2.500 9.200a1.900 1.900 0 1 1 0 3.800a1.900 1.900 0 1 1 0-3.800zM1.500 8C2 3.500 4.500 1 7.500 1c2.500 0 4.200 1.800 4.800 4.500l1.500-.3-2.100 4.300-3.100-3.300 1.600-.3C9.700 4.100 8.800 3.200 7.500 3.200 5.600 3.200 4 5 3.700 8z',
};

export function AbilityIcon({ icon }: { icon: IconName }) {
  return (
    <svg
      className="ability-icon"
      viewBox="0 0 14 14"
      aria-hidden="true"
    >
      <path d={PATHS[icon]} />
    </svg>
  );
}
