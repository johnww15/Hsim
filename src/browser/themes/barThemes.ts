import { z } from 'zod';
import { createBrowserStore, type Store } from '@/browser/saving';

/** How the bars of a fight are drawn, whatever the colour theme. The default is first. */
export const BAR_THEME_IDS = ['glass', 'steel', 'flat'] as const;

export type BarThemeId = (typeof BAR_THEME_IDS)[number];

export const DEFAULT_BAR_THEME: BarThemeId = 'glass';

export const BAR_THEME_NAMES: Record<BarThemeId, string> = {
  glass: 'Glass',
  steel: 'Steel',
  flat: 'Flat',
};

export type BarThemeStore = Store<BarThemeId>;

export const createBrowserBarThemeStore = (storage: () => Storage): BarThemeStore =>
  createBrowserStore<BarThemeId>(
    storage,
    'healing-simulator:bar-theme',
    z.enum(BAR_THEME_IDS),
    'bar theme',
  );
