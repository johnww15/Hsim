import { configureStore } from '@reduxjs/toolkit';
import { appSlice } from './appSlice';

// Application state only. Combat state belongs to the simulation.
export function createAppStore() {
  return configureStore({ reducer: { app: appSlice.reducer } });
}

export type AppStore = ReturnType<typeof createAppStore>;
export type RootState = ReturnType<AppStore['getState']>;
