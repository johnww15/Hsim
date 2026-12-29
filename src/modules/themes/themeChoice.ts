import { createContext, useContext } from 'react';
import type { ThemeId } from './themes';

export interface ThemeChoice {
  themeId: ThemeId;
  choose: (themeId: ThemeId) => void;
}

/** Without a provider the look cannot be changed, which suits screens shown in tests. */
export const ThemeContext = createContext<ThemeChoice>({ themeId: 'classic', choose: () => {} });

export const useThemeChoice = () => useContext(ThemeContext);
