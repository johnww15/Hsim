import { Button } from '@fluentui/react-components';
import type { FightController, FightSnapshot } from '../../controller/fightController';

interface FightControlsProps {
  controller: FightController;
  snapshot: FightSnapshot;
  pauseKey: string;
}

/** Start before a fight, and pause or resume during one. */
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
  // It stays while paused, so nothing below it moves.
  return (
    <Button onClick={() => controller.togglePause()}>
      {status === 'paused' ? 'Resume' : 'Pause'} ({pauseKey})
    </Button>
  );
}
