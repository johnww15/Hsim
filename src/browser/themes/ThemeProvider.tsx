import { FluentProvider } from '@fluentui/react-components';
import { useEffect, useState, type ReactNode } from 'react';
import { DEFAULT_BAR_THEME, type BarThemeId, type BarThemeStore } from './barThemes';
import { ThemeContext } from './themeChoice';
import { DEFAULT_THEME, type ThemeId, THEMES } from './themes';
import type { ThemeStore } from './themeStore';

interface ThemeProviderProps {
  store: ThemeStore;
  barStore: BarThemeStore;
  children: ReactNode;
}

export function ThemeProvider({ store, barStore, children }: ThemeProviderProps) {
  const [themeId, setThemeId] = useState<ThemeId>(() => store.load() ?? DEFAULT_THEME);
  const choose = (next: ThemeId) => {
    setThemeId(next);
    store.save(next);
  };
  const [barThemeId, setBarThemeId] = useState<BarThemeId>(
    () => barStore.load() ?? DEFAULT_BAR_THEME,
  );
  const chooseBars = (next: BarThemeId) => {
    setBarThemeId(next);
    barStore.save(next);
  };

  // On the document, so menus and dialogs drawn outside the app are styled too.
  useEffect(() => {
    document.documentElement.dataset.theme = themeId;
  }, [themeId]);
  useEffect(() => {
    document.documentElement.dataset.bars = barThemeId;
  }, [barThemeId]);

  return (
    <ThemeContext.Provider value={{ themeId, choose, barThemeId, chooseBars }}>
      <FluentProvider theme={THEMES[themeId].theme}>{children}</FluentProvider>
    </ThemeContext.Provider>
  );
}
