import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { createBrowserThemeStore, ThemeProvider } from './modules/themes';
import './styles/index.css';

const themeStore = createBrowserThemeStore(() => window.localStorage);

const root = document.getElementById('root');
if (!root) {
  throw new Error('Missing #root element in index.html');
}

createRoot(root).render(
  <StrictMode>
    <ThemeProvider store={themeStore}>
      <App />
    </ThemeProvider>
  </StrictMode>,
);
