import type { FightController, FightSnapshot } from '../../controller/fightController';
import type { useFightKeys } from '../../hooks/useFightKeys';
import { endReason } from '../fight/endReason';
import { SkippedCasts } from '../fight/SkippedCasts';
import { Results } from '../results/Results';
import type { DialogName } from './dialogName';
import { EndMenu } from './EndMenu';
import { KeyBindings } from './KeyBindings';
import { MechanicSwitches } from './MechanicSwitches';
import { PauseMenu } from './PauseMenu';
import { SettingsMenu } from './SettingsMenu';
import { Tutorial } from './Tutorial';

interface FightMenusProps {
  controller: FightController;
  snapshot: FightSnapshot;
  keys: ReturnType<typeof useFightKeys>;
  dialog: DialogName | null;
  onDialog: (dialog: DialogName | null) => void;
  abilityName: (id: string) => string;
}

/** Every dialog over the fight screen. Only one shows at a time. */
export function FightMenus(props: FightMenusProps) {
  const { controller, snapshot, keys, dialog, onDialog, abilityName } = props;
  const { status, encounter, replaying } = snapshot;
  const finished = status === 'completed' || status === 'failed';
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
      <EndMenu
        open={finished && dialog === null}
        won={status === 'completed'}
        reason={endReason(snapshot)}
        replaying={replaying}
        canReplay={snapshot.canReplay}
        onPlayAgain={() => controller.restart()}
        onWatchReplay={() => controller.watchReplay()}
        onResults={() => onDialog('results')}
        onChangeSetup={() => controller.toSetup()}
      >
        <SkippedCasts
          skipped={snapshot.skipped}
          abilityName={abilityName}
        />
      </EndMenu>
      <Results
        report={controller.report}
        open={dialog === 'results'}
        onOpenChange={toggle('results')}
      />
      <Tutorial
        encounter={{ ...encounter, abilities: snapshot.abilities }}
        pauseKey={keys.pauseKey}
        selfKey={keys.selfKey}
        moveKeys={keys.moveKeys}
        open={dialog === 'tutorial'}
        onOpenChange={toggle('tutorial')}
      />
      <MechanicSwitches
        mechanics={controller.switchable}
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
