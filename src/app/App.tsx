import { Title1 } from '@fluentui/react-components';
import { useState } from 'react';
import { firstFight } from '../modules/encounters';
import { createBrowserBindingStore } from '../modules/input';
import {
  createBrowserAttemptStore,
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
    ),
  );

  const [bindingStore] = useState(() => createBrowserBindingStore(() => window.localStorage));

  return (
    <main className="app">
      <Title1 as="h1">Healing Simulator</Title1>
      {screen === 'fight' && <FightScreen controller={controller} bindingStore={bindingStore} />}
    </main>
  );
}
