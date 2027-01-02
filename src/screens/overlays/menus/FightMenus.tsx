import { memo } from 'react';
import type { FightController } from '@/screens/controller/fightController';
import type { useFightKeys } from '@/screens/controller/useFightKeys';
import { FightLog } from '@/screens/postgame/fightLog/FightLog';
import type { DialogName } from './dialogName';
import type { menuState } from './menuState';
import { KeyBindings } from '@/screens/shared/keyBindings/KeyBindings';
import { MechanicSwitches } from '@/screens/shared/mechanics/MechanicSwitches';
import { PauseMenu } from './PauseMenu';
import { SettingsMenu } from './settings/SettingsMenu';

type Keys = ReturnType<typeof useFightKeys>;

/**
 * Only what the dialogs show, not the whole snapshot, and each the same from frame to frame.
 * That lets all of them be left alone while a fight runs.
 */
interface FightMenusProps extends ReturnType<typeof menuState> {
  controller: FightController;
  switchable: FightController['switchable'];
  actions: Keys['actions'];
  bindings: Keys['bindings'];
  onRebind: Keys['rebind'];
  onReset: Keys['reset'];
  dialog: DialogName | null;
  onDialog: (dialog: DialogName | null) => void;
  onRestart: () => void;
}

/** Every dialog over the fight screen. Only one shows at a time. */
export const FightMenus = memo(function FightMenus(props: FightMenusProps) {
  const { controller, switchable, dialog, onDialog, onRestart } = props;
  const { status, encounter, replaying, classId, speed, grid, off } = props;
  const { actions, bindings, onRebind, onReset } = props;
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
          classId={classId}
          onClass={(id) => controller.setClass(id)}
          speed={speed}
          onSpeed={(speed) => controller.setSpeed(speed)}
          grid={grid}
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
        mechanics={switchable}
        encounter={encounter}
        off={off}
        noGrid={grid === 'off'}
        locked={status === 'running' || status === 'paused'}
        onSwitch={(id, on) => controller.setMechanic(id, on)}
        open={dialog === 'boss'}
        onOpenChange={toggle('boss')}
      />
      <KeyBindings
        actions={actions}
        bindings={bindings}
        onRebind={onRebind}
        onReset={onReset}
        open={dialog === 'keys'}
        onOpenChange={toggle('keys')}
      />
    </>
  );
});
