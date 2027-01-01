import type { FightController, FightSnapshot } from '@/screens/controller/fightController';
import type { useFightKeys } from '@/screens/controller/useFightKeys';
import { FightLog } from '@/screens/postgame/fightLog/FightLog';
import type { DialogName } from './dialogName';
import { KeyBindings } from '@/screens/shared/keyBindings/KeyBindings';
import { MechanicSwitches } from '@/screens/shared/mechanics/MechanicSwitches';
import { PauseMenu } from './PauseMenu';
import { SettingsMenu } from './settings/SettingsMenu';

interface FightMenusProps {
  controller: FightController;
  snapshot: FightSnapshot;
  keys: ReturnType<typeof useFightKeys>;
  dialog: DialogName | null;
  onDialog: (dialog: DialogName | null) => void;
  onRestart: () => void;
}

/** Every dialog over the fight screen. Only one shows at a time. */
export function FightMenus(props: FightMenusProps) {
  const { controller, snapshot, keys, dialog, onDialog, onRestart } = props;
  const { status, encounter, replaying } = snapshot;
  const toggle = (name: DialogName) => (open: boolean) => onDialog(open ? name : null);

  return (
    <>
      <PauseMenu
        // A replay is paused without it, so its timeline can still be pointed at.
        open={status === 'paused' && dialog === null && !replaying}
        onResume={() => controller.togglePause()}
        onRestart={onRestart}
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
      <FightLog
        report={controller.report}
        open={dialog === 'fightLog'}
        onOpenChange={toggle('fightLog')}
      />
      <MechanicSwitches
        mechanics={controller.switchable}
        encounter={encounter}
        off={snapshot.off}
        noGrid={snapshot.grid === 'off'}
        locked={status === 'running' || status === 'paused'}
        onSwitch={(id, on) => controller.setMechanic(id, on)}
        open={dialog === 'boss'}
        onOpenChange={toggle('boss')}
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
