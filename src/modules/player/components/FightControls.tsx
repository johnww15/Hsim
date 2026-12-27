import { Button } from '@fluentui/react-components';
import type { FightController, FightSnapshot } from '../controller/fightController';

interface FightControlsProps {
  controller: FightController;
  snapshot: FightSnapshot;
}

export function FightControls({ controller, snapshot }: FightControlsProps) {
  const { status, replaying, canReplay } = snapshot;
  const inProgress = status === 'running' || status === 'paused';

  return (
    <div className="row">
      {status === 'ready' && (
        <Button appearance="primary" onClick={() => controller.start()}>
          Start
        </Button>
      )}
      {inProgress && (
        <Button onClick={() => controller.togglePause()}>
          {status === 'paused' ? 'Resume (P)' : 'Pause (P)'}
        </Button>
      )}
      {status !== 'ready' && (
        <Button onClick={() => controller.restart()}>{replaying ? 'Play again' : 'Restart'}</Button>
      )}
      {canReplay && !inProgress && (
        <Button onClick={() => controller.watchReplay()}>Watch replay</Button>
      )}
    </div>
  );
}
