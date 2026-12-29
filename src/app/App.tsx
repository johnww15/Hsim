import { Title3 } from '@fluentui/react-components';
import { useState } from 'react';
import { firstFight } from '../modules/encounters';
import { createBrowserBindingStore } from '../modules/input';
import {
  createBrowserAttemptStore,
  createBrowserBarStore,
  createBrowserClassStore,
  createBrowserGridStore,
  createBrowserSwitchStore,
  createFightController,
  FightScreen,
} from '../modules/player';
import { useAppSelector } from '../store/hooks';

export function App() {
  const screen = useAppSelector((state) => state.app.screen);
  const [controller] = useState(() =>
    createFightController(
      firstFight,
      createBrowserAttemptStore(() => window.localStorage),
      undefined,
      createBrowserBarStore(() => window.localStorage),
      createBrowserSwitchStore(() => window.localStorage),
      createBrowserGridStore(() => window.localStorage),
      createBrowserClassStore(() => window.localStorage),
    ),
  );

  const [bindingStore] = useState(() => createBrowserBindingStore(() => window.localStorage));

  return (
    <main className="app">
      <Title3 as="h1">Healing Simulator</Title3>
      {screen === 'fight' && (
        <FightScreen
          controller={controller}
          bindingStore={bindingStore}
        />
      )}
    </main>
  );
}
