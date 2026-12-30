import { Button, Title3 } from '@fluentui/react-components';
import type { ReactNode } from 'react';

interface OutcomePanelProps {
  won: boolean;
  reason: string;
  replaying: boolean;
  canReplay: boolean;
  onPlayAgain: () => void;
  onWatchReplay: () => void;
  onResults: () => void;
  onChangeSetup: () => void;
  /** Anything more to say about how it went. */
  children?: ReactNode;
}

/** How the fight went and what to do next, where the battlefield was. */
export function OutcomePanel(props: OutcomePanelProps) {
  const { won, reason, replaying, canReplay, children } = props;

  return (
    <section
      className="intermission outcome"
      aria-label="Result"
    >
      <Title3 as="h2">{won ? 'Victory' : 'Defeat'}</Title3>
      <p className="end-reason">{reason}</p>
      {replaying && <p className="replay-note">This was a replay of your last attempt</p>}
      {children}
      <div className="outcome-actions">
        <Button
          appearance="primary"
          onClick={props.onPlayAgain}
        >
          Play again
        </Button>
        {canReplay && <Button onClick={props.onWatchReplay}>Watch replay</Button>}
        <Button onClick={props.onResults}>Results</Button>
        <Button onClick={props.onChangeSetup}>Change setup</Button>
      </div>
    </section>
  );
}
