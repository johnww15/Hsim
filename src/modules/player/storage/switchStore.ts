import { z } from 'zod';
import { createBrowserStore, createMemoryStore, type Store } from '../../persistence';

/**
 * Remembers the mechanics switched off. Keeping those, not the ones left on,
 * means a mechanic added later starts on.
 */
export type SwitchStore = Store<readonly string[]>;

const savedSchema = z.array(z.string());

export const createBrowserSwitchStore = (storage: () => Storage): SwitchStore =>
  createBrowserStore<readonly string[]>(
    storage,
    'healing-simulator:mechanics-off',
    savedSchema,
    'mechanic switches',
  );

export const createMemorySwitchStore = (): SwitchStore => createMemoryStore<readonly string[]>();
