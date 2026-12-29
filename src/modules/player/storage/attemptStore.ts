import { attemptSchema, type Attempt } from '../../encounters';
import { createBrowserStore, createMemoryStore, type Store } from '../../persistence';

/** Keeps the last finished attempt. */
export type AttemptStore = Store<Attempt>;

export const createBrowserAttemptStore = (storage: () => Storage): AttemptStore =>
  createBrowserStore(storage, 'healing-simulator:last-attempt', attemptSchema, 'attempt');

export const createMemoryAttemptStore = (): AttemptStore => createMemoryStore<Attempt>();
