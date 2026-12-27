import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export type Screen = 'fight';

interface AppState {
  screen: Screen;
}

const initialState: AppState = { screen: 'fight' };

export const appSlice = createSlice({
  name: 'app',
  initialState,
  reducers: {
    screenChanged(state, action: PayloadAction<Screen>) {
      state.screen = action.payload;
    },
  },
});
