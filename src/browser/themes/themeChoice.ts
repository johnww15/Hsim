import { createContext, useContext } from 'react';
import { DEFAULT_THEME, type ThemeId } from './themes';

interface ThemeChoice {
  themeId: ThemeId;
  choose: (themeId: ThemeId) => void;
}

/** Without a provider the look cannot be changed, which suits screens shown in tests. */
export const ThemeContext = createContext<ThemeChoice>({
  themeId: DEFAULT_THEME,
  choose: () => {},
});

export const useThemeChoice = () => useContext(ThemeContext);
