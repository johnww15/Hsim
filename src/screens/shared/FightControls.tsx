import { Button } from '@fluentui/react-components';
import type { FightController, FightSnapshot } from '@/screens/controller/fightController';

interface FightControlsProps {
  controller: FightController;
  snapshot: FightSnapshot;
  pauseKey: string;
  /** Show the buttons of a fight before there is one, for the tutorial. */
  asInFight?: boolean;
  /** There is nothing to pause while the fight is being counted in, or held at its end. */
  counting?: boolean;
  onStart: () => void;
}

/** Start before a fight, and pause or resume during one. */
export function FightControls(props: FightControlsProps) {
  const { controller, snapshot, pauseKey, asInFight, counting, onStart } = props;
  const { status } = snapshot;

  if (status === 'ready' && !asInFight) {
    return (
      <Button
        appearance="primary"
        size="large"
        className="start-button"
        // One name, whichever word is showing.
        aria-label="Start"
        onClick={onStart}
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
      <Button
        disabled={counting}
        onClick={() => controller.togglePause()}
      >
        {status === 'paused' ? 'Resume' : 'Pause'} ({pauseKey})
      </Button>
      {snapshot.replaying && <Button onClick={() => controller.endReplay()}>End replay</Button>}
    </>
  );
}
