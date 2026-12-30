import { z } from 'zod';
import { GRID_SIZES, type GridSize } from '../../entities';
import { createBrowserStore, createMemoryStore, type Store } from '../../persistence';

/** A size of grid, or none at all. */
export type GridChoice = GridSize | 'off';

/** Remembers the grid the player chose. */
export type GridStore = Store<GridChoice>;

export const createBrowserGridStore = (storage: () => Storage): GridStore =>
  createBrowserStore<GridChoice>(
    storage,
    'healing-simulator:grid-size',
    z.union([z.literal(GRID_SIZES), z.literal('off')]),
    'grid size',
  );

export const createMemoryGridStore = (): GridStore => createMemoryStore<GridChoice>();
