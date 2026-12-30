import { Body1, Title3 } from '@fluentui/react-components';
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

export function App() {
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
      <header className="title">
        <Title3 as="h1">Healing Simulator</Title3>
        <Body1 as="p">Keep your group alive!</Body1>
      </header>
      <FightScreen
        controller={controller}
        bindingStore={bindingStore}
      />
    </main>
  );
}
