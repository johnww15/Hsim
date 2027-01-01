import { categoryOf, type MechanicCategoryId } from './mechanicCategories';

/**
 * What a mechanic puts the healer up against. Each mechanic lists its own, and a boss is rated on
 * each, so a rating can be greyed once nothing left in the fight brings it.
 */
export const MECHANIC_THREATS = [
  // Hits on the tank.
  'tank',
  // Damage on everyone that never lets up.
  'steady',
  // Sudden or short, heavy damage on anyone but the tank.
  'burst',
  // Healing that has to be spent before health comes back.
  'absorb',
  // Something to cleanse.
  'dispelling',
  // Somewhere the healer has to move to or from.
  'movement',
  // Targets, timing or places that change from one attempt to the next.
  'randomness',
] as const;

export type MechanicThreat = (typeof MECHANIC_THREATS)[number];

interface Threatening {
  id: string;
  threats?: readonly MechanicThreat[];
  category?: MechanicCategoryId;
  pool?: unknown;
}

/** The threats a boss has mechanics for, none of which will happen as the fight is set up. */
export function silencedThreats(
  mechanics: readonly Threatening[],
  off: readonly string[],
  noGrid: boolean,
): ReadonlySet<MechanicThreat> {
  const happening = mechanics.filter(
    (mechanic) => !off.includes(mechanic.id) && !(noGrid && categoryOf(mechanic).needsGrid),
  );
  const still = new Set(happening.flatMap((mechanic) => mechanic.threats ?? []));
  return new Set(
    mechanics.flatMap((mechanic) => mechanic.threats ?? []).filter((threat) => !still.has(threat)),
  );
}
