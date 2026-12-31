import { z } from 'zod';
import { createBrowserStore, createMemoryStore, type Store } from '.';

/** Remembers the boss the player chose. */
export type BossStore = Store<string>;

export const createBrowserBossStore = (storage: () => Storage): BossStore =>
  createBrowserStore<string>(storage, 'healing-simulator:boss', z.string(), 'boss');

export const createMemoryBossStore = (): BossStore => createMemoryStore<string>();
