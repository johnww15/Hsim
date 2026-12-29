import { z } from 'zod';
import { HEALER_CLASSES } from '../../encounters';
import { createBrowserStore, createMemoryStore, type Store } from '../../persistence';

export const SLOT_COUNT = 12;

/** The ability in each slot of the action bar, or null for an empty one. */
export type ActionBar = readonly (string | null)[];

export function defaultBar(abilityIds: string[]): ActionBar {
  return Array.from({ length: SLOT_COUNT }, (_, slot) => abilityIds[slot] ?? null);
}

/**
 * Puts an ability in a slot, or empties it. No other slot changes, so one
 * ability can be on several, to be used from several keys.
 */
export function assignSlot(bar: ActionBar, slot: number, abilityId: string | null): ActionBar {
  const next = [...bar];
  next[slot] = abilityId;
  return next;
}

/** A saved bar made safe to use: abilities the game no longer has are dropped. */
export function restoreBar(saved: ActionBar | null, abilityIds: string[]): ActionBar {
  const bar = defaultBar([]).map((_, slot) => {
    const id = saved?.[slot] ?? null;
    return id !== null && abilityIds.includes(id) ? id : null;
  });
  return bar.some((id) => id !== null) ? bar : defaultBar(abilityIds);
}

export type BarStore = Store<ActionBar>;

const savedSchema = z.array(z.string().nullable());

/** Each healer class keeps its own bar. */
export type BarStores = (classId: string) => BarStore;

export const createBrowserBarStore =
  (storage: () => Storage): BarStores =>
  (classId) => {
    // The first class keeps the name its bar was saved under before there were others.
    const suffix = classId === HEALER_CLASSES[0]!.id ? '' : `:${classId}`;
    const key = `healing-simulator:action-bar${suffix}`;
    return createBrowserStore<ActionBar>(storage, key, savedSchema, 'action bar');
  };

export function createMemoryBarStore(): BarStores {
  const stores = new Map<string, BarStore>();
  return (classId) => {
    const store = stores.get(classId) ?? createMemoryStore<ActionBar>();
    stores.set(classId, store);
    return store;
  };
}
