import type { Role } from '../../../../rules/units';

/** Drawn in a box 14 across. */
const ROLES: Record<Role, { label: string; path: string }> = {
  // A shield.
  tank: {
    label: 'Tank',
    path: 'M7 1l5.500 2v4c0 3.200-2.300 5-5.500 6-3.200-1-5.500-2.800-5.500-6V3z',
  },
  // A cross.
  healer: { label: 'Healer', path: 'M5 1.500h4V5h3.500v4H9v3.500H5V9H1.500V5H5z' },
  // An arrow, point up and to the right.
  ranged: {
    label: 'Ranged DPS',
    path: 'M6 1.500h6.500V8l-2.200-2.200-5 5 .2 2.200-1.500.5-.8-2-2-.8.5-1.500 2.200.2 5-5z',
  },
  // A sword, point up.
  melee: {
    label: 'Melee DPS',
    path: 'M7 .5l2 2.500v6h3v2H8v3H6v-3H2V9h3V3z',
  },
};

/** What a unit does in the group, told apart by shape and named for those who cannot see it. */
export function RoleIcon({ role }: { role: Role }) {
  const { label, path } = ROLES[role];
  return (
    <svg
      className="role-icon"
      viewBox="0 0 14 14"
      role="img"
      aria-label={label}
    >
      <title>{label}</title>
      <path d={path} />
    </svg>
  );
}
