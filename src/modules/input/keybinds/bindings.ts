import { z } from 'zod';
import { createBrowserStore, createMemoryStore, type Store } from '../../persistence';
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
export type BindingStore = Store<Bindings>;

const savedSchema = z.record(z.string(), z.string());

export const createBrowserBindingStore = (storage: () => Storage): BindingStore =>
  createBrowserStore(storage, 'healing-simulator:key-bindings', savedSchema, 'key bindings');

export const createMemoryBindingStore = (): BindingStore => createMemoryStore<Bindings>();
