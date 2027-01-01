import { Body1, Title3 } from '@fluentui/react-components';
import { useState } from 'react';
import { BOSSES } from '../content';
import { createBrowserBindingStore } from '../browser/controls';
import {
  createBrowserAttemptStore,
  createBrowserBarStore,
  createBrowserBossStore,
  createBrowserClassStore,
  createBrowserGridStore,
  createBrowserSwitchStore,
} from '../browser/saving';
import { createFightController, FightScreen } from '../screens';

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
      <header className="title">
        <Title3 as="h1">Healing Simulator</Title3>
        <Body1 as="p">Keep your group alive!</Body1>
      </header>
      <FightScreen
        controller={controller}
        bindingStore={bindingStore}
        countMs={1000}
        endHoldMs={500}
      />
    </main>
  );
}
