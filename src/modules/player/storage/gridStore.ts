import { z } from 'zod';
import { GRID_SIZES, type GridSize } from '../../entities';
import { createBrowserStore, createMemoryStore, type Store } from '../../persistence';

/** Remembers the size of grid the player chose. */
export type GridStore = Store<GridSize>;

export const createBrowserGridStore = (storage: () => Storage): GridStore =>
  createBrowserStore<GridSize>(
    storage,
    'healing-simulator:grid-size',
    z.literal(GRID_SIZES),
    'grid size',
  );

export const createMemoryGridStore = (): GridStore => createMemoryStore<GridSize>();
