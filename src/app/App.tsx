import { useState } from 'react';
import { BOSSES } from '@/content';
import { createBrowserBindingStore } from '@/browser/controls';
import {
  createBrowserAttemptStore,
  createBrowserBarStore,
  createBrowserBossStore,
  createBrowserClassStore,
  createBrowserGridStore,
  createBrowserSwitchStore,
} from '@/browser/saving';
import { createFightController, GameScreen } from '@/screens';
import { Title } from './Title';

export function App() {
  const [controller] = useState(() =>
    createFightController(
      BOSSES,
      createBrowserAttemptStore(() => window.localStorage),
      undefined,
      createBrowserBarStore(() => window.localStorage),
      createBrowserSwitchStore(() => window.localStorage),
      createBrowserGridStore(() => window.localStorage),
      createBrowserClassStore(() => window.localStorage),
      createBrowserBossStore(() => window.localStorage),
    ),
  );

  const [bindingStore] = useState(() => createBrowserBindingStore(() => window.localStorage));

  return (
    <main className="app">
      <Title />
      <span className="version">v{__APP_VERSION__}</span>
      <GameScreen
        controller={controller}
        bindingStore={bindingStore}
        countMs={1000}
        endHoldMs={500}
      />
    </main>
  );
}
