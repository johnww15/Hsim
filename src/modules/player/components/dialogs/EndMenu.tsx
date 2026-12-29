import {
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
} from '@fluentui/react-components';
import type { ReactNode } from 'react';

interface EndMenuProps {
  open: boolean;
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

/** What to do after a fight. It stays until one of these is chosen. */
export function EndMenu(props: EndMenuProps) {
  const { open, won, reason, replaying, canReplay, children } = props;

  return (
    <Dialog
      open={open}
      modalType="alert"
    >
      <DialogSurface className="menu">
        <DialogBody>
          <DialogTitle>{won ? 'Victory' : 'Defeat'}</DialogTitle>
          <DialogContent className="menu-choices">
            <p className="end-reason">{reason}</p>
            {replaying && <p className="replay-note">This was a replay of your last attempt</p>}
            {children}
            <Button
              appearance="primary"
              onClick={props.onPlayAgain}
            >
              Play again
            </Button>
            {canReplay && <Button onClick={props.onWatchReplay}>Watch replay</Button>}
            <Button onClick={props.onResults}>Results</Button>
            <Button onClick={props.onChangeSetup}>Change setup</Button>
          </DialogContent>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}
