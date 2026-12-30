import { FluentProvider } from '@fluentui/react-components';
import { useEffect, useState, type ReactNode } from 'react';
import { ThemeContext } from './themeChoice';
import { DEFAULT_THEME, type ThemeId, THEMES } from './themes';
import type { ThemeStore } from './themeStore';

export function ThemeProvider({ store, children }: { store: ThemeStore; children: ReactNode }) {
  const [themeId, setThemeId] = useState<ThemeId>(() => store.load() ?? DEFAULT_THEME);
  const choose = (next: ThemeId) => {
    setThemeId(next);
    store.save(next);
  };

  // On the document, so menus and dialogs drawn outside the app are styled too.
  useEffect(() => {
    document.documentElement.dataset.theme = themeId;
  }, [themeId]);

  return (
    <ThemeContext.Provider value={{ themeId, choose }}>
      <FluentProvider theme={THEMES[themeId].theme}>{children}</FluentProvider>
    </ThemeContext.Provider>
  );
}
