import { z } from 'zod';
import type { Chord } from './chord';

/** Which chord performs each action. */
export type Bindings = Record<string, Chord>;

/** Actions sharing a chord with another, in the order given. */
export function conflictingActions(bindings: Bindings): string[] {
  const chords = Object.values(bindings);
  return Object.keys(bindings).filter(
    (action) => chords.indexOf(bindings[action]!) !== chords.lastIndexOf(bindings[action]!),
  );
}

/** Keeps only the keys the player changed, so new defaults still reach them. */
export interface BindingStore {
  load(): Bindings;
  save(changes: Bindings): void;
}

const KEY = 'healing-simulator:key-bindings';
const savedSchema = z.record(z.string(), z.string());

/** A failure means the defaults are used, and never stops the game. */
export function createBrowserBindingStore(storage: () => Storage): BindingStore {
  return {
    load() {
      try {
        return savedSchema.safeParse(JSON.parse(storage().getItem(KEY) ?? '{}')).data ?? {};
      } catch {
        return {};
      }
    },
    save(changes) {
      try {
        storage().setItem(KEY, JSON.stringify(changes));
      } catch (error) {
        console.warn('The key bindings could not be saved.', error);
      }
    },
  };
}

/** Lasts only as long as the page. */
export function createMemoryBindingStore(): BindingStore {
  let saved: Bindings = {};
  return {
    load: () => saved,
    save: (changes) => {
      saved = changes;
    },
  };
}
