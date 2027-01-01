import { createContext, useContext } from 'react';
import { DEFAULT_BAR_THEME, type BarThemeId } from './barThemes';
import { DEFAULT_THEME, type ThemeId } from './themes';

interface ThemeChoice {
  themeId: ThemeId;
  choose: (themeId: ThemeId) => void;
  barThemeId: BarThemeId;
  chooseBars: (barThemeId: BarThemeId) => void;
}

/** Without a provider the look cannot be changed, which suits screens shown in tests. */
export const ThemeContext = createContext<ThemeChoice>({
  themeId: DEFAULT_THEME,
  choose: () => {},
  barThemeId: DEFAULT_BAR_THEME,
  chooseBars: () => {},
});

export const useThemeChoice = () => useContext(ThemeContext);
