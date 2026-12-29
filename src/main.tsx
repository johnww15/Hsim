import { FluentProvider, webDarkTheme } from '@fluentui/react-components';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { App } from './app/App';
import { createAppStore } from './store/store';
import './styles/index.css';

const root = document.getElementById('root');
if (!root) {
  throw new Error('Missing #root element in index.html');
}

createRoot(root).render(
  <StrictMode>
    <Provider store={createAppStore()}>
      <FluentProvider theme={webDarkTheme}>
        <App />
      </FluentProvider>
    </Provider>
  </StrictMode>,
);
