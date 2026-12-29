import { z } from 'zod';
import { createBrowserStore, createMemoryStore, type Store } from '../../persistence';

/** Remembers the healer class the player chose. */
export type ClassStore = Store<string>;

export const createBrowserClassStore = (storage: () => Storage): ClassStore =>
  createBrowserStore<string>(storage, 'healing-simulator:class', z.string(), 'healer class');

export const createMemoryClassStore = (): ClassStore => createMemoryStore<string>();
