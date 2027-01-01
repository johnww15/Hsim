import { Button } from '@fluentui/react-components';
import { OutcomeBanner } from './OutcomeBanner';

interface OutcomePanelProps {
  won: boolean;
  reason: string;
  canReplay: boolean;
  onPlayAgain: () => void;
  onWatchReplay: () => void;
  onFightLog: () => void;
  onChangeSetup: () => void;
}

/** How the fight went and what to do next, where the battlefield was. */
export function OutcomePanel(props: OutcomePanelProps) {
  const { won, reason, canReplay } = props;

  return (
    <section
      className="intermission outcome"
      aria-label="Result"
    >
      <OutcomeBanner won={won} />
      <p className="end-reason">{reason}</p>
      <div className="outcome-actions">
        <Button
          appearance="primary"
          onClick={props.onPlayAgain}
        >
          Try again
        </Button>
        {canReplay && <Button onClick={props.onWatchReplay}>Watch replay</Button>}
        <Button onClick={props.onFightLog}>Fight log</Button>
        <Button onClick={props.onChangeSetup}>Change setup</Button>
      </div>
    </section>
  );
}
