import { attemptSchema, type Attempt } from '../../rules/fight';
import { createBrowserStore, createMemoryStore, type Store } from '.';

/** Keeps the last finished attempt. */
export type AttemptStore = Store<Attempt>;

export const createBrowserAttemptStore = (storage: () => Storage): AttemptStore =>
  createBrowserStore(storage, 'healing-simulator:last-attempt', attemptSchema, 'attempt');

export const createMemoryAttemptStore = (): AttemptStore => createMemoryStore<Attempt>();
