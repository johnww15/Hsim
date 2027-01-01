import { Button, Tab, TabList } from '@fluentui/react-components';
import type { ReactNode } from 'react';
import type { FightController, FightSnapshot } from '@/screens/controller/fightController';
import type { useFightKeys } from '@/screens/controller/useFightKeys';
import { KeyList } from '@/screens/shared/keyBindings/KeyBindings';
import { MechanicList } from '@/screens/shared/mechanics/MechanicList';
import { BossCarousel } from './bossPicker/BossCarousel';
import { ClassCarousel } from './classPicker/ClassCarousel';
import { GridPicker } from './bossPicker/GridPicker';
import { OptionsForm } from './OptionsForm';
import { TABS, type TabName } from './tabs';

interface SetupPanelProps {
  controller: FightController;
  snapshot: FightSnapshot;
  keys: ReturnType<typeof useFightKeys>;
  /** The battlefield as the choices leave it. */
  preview: ReactNode;
  onTutorial: () => void;
  /** Held above, so it survives the panel being swapped out. */
  tab: TabName;
  onTab: (tab: TabName) => void;
}

/** Everything that sets up a fight, where the battlefield will be. */
export function SetupPanel({
  controller,
  snapshot,
  keys,
  preview,
  onTutorial,
  tab,
  onTab,
}: SetupPanelProps) {
  return (
    <section
      className="intermission"
      aria-label="Setup"
    >
      <div className="setup-tabs">
        <TabList
          selectedValue={tab}
          onTabSelect={(_, data) => onTab(data.value as TabName)}
        >
          {TABS.map(({ value, name }) => (
            <Tab
              key={value}
              value={value}
              data-tour={`tab-${value}`}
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
        {tab === 'boss' && (
          <BossCarousel
            bosses={controller.bosses}
            bossId={snapshot.bossId}
            onBoss={(id) => controller.setBoss(id)}
            off={snapshot.off}
            grid={snapshot.grid}
          >
            <MechanicList
              mechanics={controller.switchable}
              encounter={snapshot.encounter}
              off={snapshot.off}
              noGrid={snapshot.grid === 'off'}
              locked={false}
              onSwitch={(id, on) => controller.setMechanic(id, on)}
              gridPicker={
                <GridPicker
                  grid={snapshot.grid}
                  onGrid={(choice) => controller.setGrid(choice)}
                />
              }
            />
          </BossCarousel>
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
