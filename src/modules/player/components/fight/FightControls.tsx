import { Button } from '@fluentui/react-components';
import type { FightController, FightSnapshot } from '../../controller/fightController';

interface FightControlsProps {
  controller: FightController;
  snapshot: FightSnapshot;
  pauseKey: string;
}

/** Start before a fight, and pause during one. */
export function FightControls({ controller, snapshot, pauseKey }: FightControlsProps) {
  const { status } = snapshot;

  if (status === 'ready') {
    return (
      <Button
        appearance="primary"
        size="large"
        onClick={() => controller.start()}
      >
        Start
      </Button>
    );
  }
  if (status !== 'running') {
    return null;
  }
  return <Button onClick={() => controller.togglePause()}>Pause ({pauseKey})</Button>;
}
