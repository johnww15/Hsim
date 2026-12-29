import { Button } from '@fluentui/react-components';
import type { FightController, FightSnapshot } from '../../controller/fightController';

interface FightControlsProps {
  controller: FightController;
  snapshot: FightSnapshot;
  pauseKey: string;
}

const SPEEDS = [0.5, 1, 1.5];

export function FightControls({ controller, snapshot, pauseKey }: FightControlsProps) {
  const { status, speed, replaying, canReplay } = snapshot;
  const inProgress = status === 'running' || status === 'paused';

  return (
    <div className="row">
      {status === 'ready' && (
        <Button
          appearance="primary"
          onClick={() => controller.start()}
        >
          Start
        </Button>
      )}
      {inProgress && (
        <Button onClick={() => controller.togglePause()}>
          {status === 'paused' ? 'Resume' : 'Pause'} ({pauseKey})
        </Button>
      )}
      {status !== 'ready' && (
        <Button onClick={() => controller.restart()}>{replaying ? 'Play again' : 'Restart'}</Button>
      )}
      {canReplay && !inProgress && (
        <Button onClick={() => controller.watchReplay()}>Watch replay</Button>
      )}
      <div
        className="speeds"
        role="group"
        aria-label="Speed"
      >
        {SPEEDS.map((option) => (
          <Button
            key={option}
            appearance={option === speed ? 'primary' : 'secondary'}
            aria-pressed={option === speed}
            onClick={() => controller.setSpeed(option)}
          >
            {option}×
          </Button>
        ))}
      </div>
    </div>
  );
}
