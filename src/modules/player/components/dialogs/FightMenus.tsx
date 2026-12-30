import type { ClassProfile } from '../../../encounters';
import type { FightController, FightSnapshot } from '../../controller/fightController';
import type { useFightKeys } from '../../hooks/useFightKeys';
import { Results } from '../results/Results';
import type { DialogName } from './dialogName';
import { KeyBindings } from './KeyBindings';
import { MechanicSwitches } from './MechanicSwitches';
import { PauseMenu } from './PauseMenu';
import { SettingsMenu } from './SettingsMenu';
import { Tutorial } from './Tutorial';

interface FightMenusProps {
  looks: ClassProfile['looks'];
  controller: FightController;
  snapshot: FightSnapshot;
  keys: ReturnType<typeof useFightKeys>;
  dialog: DialogName | null;
  onDialog: (dialog: DialogName | null) => void;
}

/** Every dialog over the fight screen. Only one shows at a time. */
export function FightMenus(props: FightMenusProps) {
  const { looks, controller, snapshot, keys, dialog, onDialog } = props;
  const { status, encounter, replaying } = snapshot;
  const toggle = (name: DialogName) => (open: boolean) => onDialog(open ? name : null);

  return (
    <>
      <PauseMenu
        open={status === 'paused' && dialog === null}
        replaying={replaying}
        onResume={() => controller.togglePause()}
        onRestart={() => controller.restart()}
        onQuit={() => controller.toSetup()}
      >
        <SettingsMenu
          classId={snapshot.classId}
          onClass={(id) => controller.setClass(id)}
          speed={snapshot.speed}
          onSpeed={(speed) => controller.setSpeed(speed)}
          grid={snapshot.grid}
          locked={status === 'paused'}
          onGrid={(choice) => controller.setGrid(choice)}
          onOpen={onDialog}
        />
      </PauseMenu>
      <Results
        report={controller.report}
        open={dialog === 'results'}
        onOpenChange={toggle('results')}
      />
      <Tutorial
        looks={looks}
        encounter={{ ...encounter, abilities: snapshot.abilities }}
        pauseKey={keys.pauseKey}
        selfKey={keys.selfKey}
        moveKeys={keys.moveKeys}
        open={dialog === 'tutorial'}
        onOpenChange={toggle('tutorial')}
      />
      <MechanicSwitches
        mechanics={controller.switchable}
        encounter={encounter}
        off={snapshot.off}
        noGrid={snapshot.grid === 'off'}
        locked={status === 'running' || status === 'paused'}
        onSwitch={(id, on) => controller.setMechanic(id, on)}
        open={dialog === 'mechanics'}
        onOpenChange={toggle('mechanics')}
      />
      <KeyBindings
        actions={keys.actions}
        bindings={keys.bindings}
        onRebind={keys.rebind}
        onReset={keys.reset}
        open={dialog === 'keys'}
        onOpenChange={toggle('keys')}
      />
    </>
  );
}
