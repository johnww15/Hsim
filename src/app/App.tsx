import { Body1, Title1 } from '@fluentui/react-components';
import { useAppSelector } from '../store/hooks';

export function App() {
  const screen = useAppSelector((state) => state.app.screen);

  return (
    <main className="app">
      <Title1 as="h1">Healing Simulator</Title1>
      {screen === 'home' && <Body1>No encounter is available yet.</Body1>}
    </main>
  );
}
