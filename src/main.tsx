import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import {
  createBrowserBarThemeStore,
  createBrowserThemeStore,
  ThemeProvider,
} from './browser/themes';
import { fitWindow } from './browser/fitWindow';
import './styles/index.css';

fitWindow();

const themeStore = createBrowserThemeStore(() => window.localStorage);
const barThemeStore = createBrowserBarThemeStore(() => window.localStorage);

const root = document.getElementById('root');
if (!root) {
  throw new Error('Missing #root element in index.html');
}

createRoot(root).render(
  <StrictMode>
    <ThemeProvider
      store={themeStore}
      barStore={barThemeStore}
    >
      <App />
    </ThemeProvider>
  </StrictMode>,
);
