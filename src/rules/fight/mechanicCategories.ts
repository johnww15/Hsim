/**
 * The kinds of mechanic a player sorts through before a fight, in the order they are listed. A new
 * kind is one more entry here: the encounter schema and the switches follow it.
 */
export const MECHANIC_CATEGORIES = [
  { id: 'attacks', title: 'Boss attacks', needsGrid: false },
  { id: 'grid', title: 'Movement mechanics', needsGrid: true },
] as const;

export type MechanicCategory = (typeof MECHANIC_CATEGORIES)[number];

export type MechanicCategoryId = MechanicCategory['id'];

export const CATEGORY_IDS = MECHANIC_CATEGORIES.map((category) => category.id);

/**
 * A mechanic says its category where it cannot be told from what it does. Left out, one with a pool
 * belongs to the grid and anything else is an attack.
 */
export function categoryOf(mechanic: {
  category?: MechanicCategoryId;
  pool?: unknown;
}): MechanicCategory {
  const id = mechanic.category ?? (mechanic.pool ? 'grid' : 'attacks');
  return MECHANIC_CATEGORIES.find((category) => category.id === id)!;
}
