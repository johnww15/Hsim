import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export type Screen = 'home';

interface AppState {
  screen: Screen;
}

const initialState: AppState = { screen: 'home' };

export const appSlice = createSlice({
  name: 'app',
  initialState,
  reducers: {
    screenChanged(state, action: PayloadAction<Screen>) {
      state.screen = action.payload;
    },
  },
});
