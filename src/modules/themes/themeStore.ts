import { z } from 'zod';
import { createBrowserStore, type Store } from '../persistence';
import { THEME_IDS, type ThemeId } from './themes';

export type ThemeStore = Store<ThemeId>;

export const createBrowserThemeStore = (storage: () => Storage): ThemeStore =>
  createBrowserStore<ThemeId>(storage, 'healing-simulator:theme', z.enum(THEME_IDS), 'theme');
