import type { z } from 'zod';

/** Somewhere to keep one value between visits. */
export interface Store<T> {
  load(): T | null;
  save(value: T): void;
}

/**
 * Keeps a value in the browser. Saved data can be old, edited by hand or
 * blocked, so a failure means there is nothing saved and never stops the game.
 */
export function createBrowserStore<T>(
  storage: () => Storage,
  key: string,
  schema: z.ZodType<T>,
  /** Names the value in a warning, such as "key bindings". */
  what: string,
): Store<T> {
  return {
    load() {
      try {
        return schema.safeParse(JSON.parse(storage().getItem(key) ?? 'null')).data ?? null;
      } catch {
        return null;
      }
    },
    save(value) {
      try {
        storage().setItem(key, JSON.stringify(value));
      } catch (error) {
        console.warn(`Could not save the ${what}.`, error);
      }
    },
  };
}

/** Lasts only as long as the page. */
export function createMemoryStore<T>(): Store<T> {
  let saved: T | null = null;
  return {
    load: () => saved,
    save: (value) => {
      saved = value;
    },
  };
}
