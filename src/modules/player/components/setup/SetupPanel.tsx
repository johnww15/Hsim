import { Button, Tab, TabList } from '@fluentui/react-components';
import { useState, type ReactNode } from 'react';
import type { FightController, FightSnapshot } from '../../controller/fightController';
import type { useFightKeys } from '../../hooks/useFightKeys';
import { KeyList } from '../dialogs/KeyBindings';
import { MechanicList } from '../dialogs/MechanicSwitches';
import { ClassCarousel } from './ClassCarousel';
import { OptionsForm } from './OptionsForm';

const TABS = [
  { value: 'class', name: 'Class' },
  { value: 'mechanics', name: 'Mechanics' },
  { value: 'keys', name: 'Key bindings' },
  { value: 'options', name: 'Options' },
] as const;

interface SetupPanelProps {
  controller: FightController;
  snapshot: FightSnapshot;
  keys: ReturnType<typeof useFightKeys>;
  /** The battlefield as the choices leave it. */
  preview: ReactNode;
  onTutorial: () => void;
}

/** Everything that sets up a fight, where the battlefield will be. */
export function SetupPanel({ controller, snapshot, keys, preview, onTutorial }: SetupPanelProps) {
  const [tab, setTab] = useState<(typeof TABS)[number]['value']>('class');

  return (
    <section
      className="intermission"
      aria-label="Setup"
    >
      <div className="setup-tabs">
        <TabList
          selectedValue={tab}
          onTabSelect={(_, data) => setTab(data.value as typeof tab)}
        >
          {TABS.map(({ value, name }) => (
            <Tab
              key={value}
              value={value}
            >
              {name}
            </Tab>
          ))}
        </TabList>
        <Button onClick={onTutorial}>Tutorial</Button>
      </div>
      <div className="setup-body">
        {tab === 'class' && (
          <ClassCarousel
            classId={snapshot.classId}
            onClass={(id) => controller.setClass(id)}
          />
        )}
        {tab === 'mechanics' && (
          <MechanicList
            mechanics={controller.switchable}
            encounter={snapshot.encounter}
            off={snapshot.off}
            noGrid={snapshot.grid === 'off'}
            locked={false}
            onSwitch={(id, on) => controller.setMechanic(id, on)}
          />
        )}
        {tab === 'keys' && (
          <KeyList
            actions={keys.actions}
            bindings={keys.bindings}
            onRebind={keys.rebind}
          >
            <Button onClick={keys.reset}>Reset to defaults</Button>
          </KeyList>
        )}
        {tab === 'options' && (
          <OptionsForm
            grid={snapshot.grid}
            onGrid={(choice) => controller.setGrid(choice)}
            speed={snapshot.speed}
            onSpeed={(speed) => controller.setSpeed(speed)}
            preview={preview}
          />
        )}
      </div>
    </section>
  );
}
