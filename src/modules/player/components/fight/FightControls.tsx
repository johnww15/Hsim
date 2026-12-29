import { Button } from '@fluentui/react-components';
import type { FightController, FightSnapshot } from '../../controller/fightController';
import type { DialogName } from '../dialogs/dialogName';
import { SettingsMenu } from '../dialogs/SettingsMenu';

interface FightControlsProps {
  controller: FightController;
  snapshot: FightSnapshot;
  pauseKey: string;
  onOpen: (dialog: DialogName) => void;
}

/** Start and settings before a fight; only pause during one. */
export function FightControls({ controller, snapshot, pauseKey, onOpen }: FightControlsProps) {
  const { status, speed } = snapshot;

  if (status === 'ready') {
    return (
      <>
        <Button
          appearance="primary"
          size="large"
          onClick={() => controller.start()}
        >
          Start
        </Button>
        <SettingsMenu
          classId={snapshot.classId}
          onClass={(id) => controller.setClass(id)}
          speed={speed}
          onSpeed={(next) => controller.setSpeed(next)}
          gridSize={snapshot.gridSize}
          locked={false}
          onGridSize={(size) => controller.setGridSize(size)}
          onOpen={onOpen}
        />
      </>
    );
  }
  if (status !== 'running') {
    return null;
  }
  return <Button onClick={() => controller.togglePause()}>Pause ({pauseKey})</Button>;
}
