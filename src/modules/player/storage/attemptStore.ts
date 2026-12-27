import { attemptSchema, type Attempt } from '../../encounters';

/** Keeps the last finished attempt. */
export interface AttemptStore {
  load(): Attempt | null;
  save(attempt: Attempt): void;
}

const KEY = 'healing-simulator:last-attempt';

/**
 * Saved data can be old, edited by hand or blocked by the browser, so a
 * failure means there is no saved attempt and never stops the game.
 */
export function createBrowserAttemptStore(storage: () => Storage): AttemptStore {
  return {
    load() {
      try {
        const text = storage().getItem(KEY);
        if (!text) return null;
        return attemptSchema.safeParse(JSON.parse(text)).data ?? null;
      } catch {
        return null;
      }
    },
    save(attempt) {
      try {
        storage().setItem(KEY, JSON.stringify(attempt));
      } catch (error) {
        console.warn('The attempt could not be saved.', error);
      }
    },
  };
}

/** Lasts only as long as the page. */
export function createMemoryAttemptStore(): AttemptStore {
  let saved: Attempt | null = null;
  return {
    load: () => saved,
    save: (attempt) => {
      saved = attempt;
    },
  };
}
