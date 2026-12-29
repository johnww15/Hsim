import { z } from 'zod';

/**
 * Remembers the mechanics switched off. Keeping those, not the ones left on,
 * means a mechanic added later starts on.
 */
export interface SwitchStore {
  load(): string[] | null;
  save(off: readonly string[]): void;
}

const KEY = 'healing-simulator:mechanics-off';
const savedSchema = z.array(z.string());

/** A failure means everything is on, and never stops the game. */
export function createBrowserSwitchStore(storage: () => Storage): SwitchStore {
  return {
    load() {
      try {
        return savedSchema.safeParse(JSON.parse(storage().getItem(KEY) ?? 'null')).data ?? null;
      } catch {
        return null;
      }
    },
    save(off) {
      try {
        storage().setItem(KEY, JSON.stringify(off));
      } catch (error) {
        console.warn('The mechanic switches could not be saved.', error);
      }
    },
  };
}

/** Lasts only as long as the page. */
export function createMemorySwitchStore(): SwitchStore {
  let saved: string[] | null = null;
  return {
    load: () => saved,
    save: (off) => {
      saved = [...off];
    },
  };
}
