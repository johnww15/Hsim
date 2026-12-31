import { Button } from '@fluentui/react-components';
import type { FightController, FightSnapshot } from '../controller/fightController';

interface FightControlsProps {
  controller: FightController;
  snapshot: FightSnapshot;
  pauseKey: string;
  /** Show the buttons of a fight before there is one, for the tutorial. */
  asInFight?: boolean;
}

/** Start before a fight, and pause or resume during one. */
export function FightControls({ controller, snapshot, pauseKey, asInFight }: FightControlsProps) {
  const { status } = snapshot;

  if (status === 'ready' && !asInFight) {
    return (
      <Button
        appearance="primary"
        size="large"
        className="start-button"
        // One name, whichever word is showing.
        aria-label="Start"
        onClick={() => controller.start()}
      >
        <span className="start-words">
          <span className="start-versus">VS</span>
          <span className="start-go">Start!</span>
        </span>
      </Button>
    );
  }
  // It stays while paused, so nothing below it moves.
  return (
    <>
      <Button onClick={() => controller.togglePause()}>
        {status === 'paused' ? 'Resume' : 'Pause'} ({pauseKey})
      </Button>
      {snapshot.replaying && <Button onClick={() => controller.endReplay()}>End replay</Button>}
    </>
  );
}
