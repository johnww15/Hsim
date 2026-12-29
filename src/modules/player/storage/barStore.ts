import { z } from 'zod';

export const SLOT_COUNT = 12;

/** The ability in each slot of the action bar, or null for an empty one. */
export type ActionBar = readonly (string | null)[];

export function defaultBar(abilityIds: string[]): ActionBar {
  return Array.from({ length: SLOT_COUNT }, (_, slot) => abilityIds[slot] ?? null);
}

/**
 * Puts an ability in a slot, or empties it. An ability has one slot at a time,
 * so one already on the bar trades places with what was there.
 */
export function assignSlot(bar: ActionBar, slot: number, abilityId: string | null): ActionBar {
  const next = [...bar];
  const from = abilityId === null ? -1 : bar.indexOf(abilityId);
  if (from !== -1) next[from] = bar[slot] ?? null;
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

export interface BarStore {
  load(): ActionBar | null;
  save(bar: ActionBar): void;
}

const KEY = 'healing-simulator:action-bar';
const savedSchema = z.array(z.string().nullable());

/** A failure means the default bar is used, and never stops the game. */
export function createBrowserBarStore(storage: () => Storage): BarStore {
  return {
    load() {
      try {
        return savedSchema.safeParse(JSON.parse(storage().getItem(KEY) ?? 'null')).data ?? null;
      } catch {
        return null;
      }
    },
    save(bar) {
      try {
        storage().setItem(KEY, JSON.stringify(bar));
      } catch (error) {
        console.warn('The action bar could not be saved.', error);
      }
    },
  };
}

/** Lasts only as long as the page. */
export function createMemoryBarStore(): BarStore {
  let saved: ActionBar | null = null;
  return {
    load: () => saved,
    save: (bar) => {
      saved = bar;
    },
  };
}
