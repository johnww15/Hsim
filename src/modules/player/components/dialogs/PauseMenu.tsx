import {
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
} from '@fluentui/react-components';
import type { ReactNode } from 'react';

interface PauseMenuProps {
  open: boolean;
  replaying: boolean;
  onResume: () => void;
  onRestart: () => void;
  onQuit: () => void;
  /** The settings button. */
  children: ReactNode;
}

export function PauseMenu(props: PauseMenuProps) {
  const { open, replaying, onResume, onRestart, onQuit, children } = props;

  return (
    <Dialog
      open={open}
      // Escape, or a click outside, carries on with the fight.
      onOpenChange={(_, data) => {
        if (!data.open) {
          onResume();
        }
      }}
    >
      <DialogSurface className="menu">
        <DialogBody>
          <DialogTitle>Paused</DialogTitle>
          <DialogContent className="menu-choices">
            <Button
              appearance="primary"
              onClick={onResume}
            >
              Resume
            </Button>
            <Button onClick={onRestart}>{replaying ? 'Play again' : 'Restart'}</Button>
            {children}
            <Button onClick={onQuit}>Quit to setup</Button>
          </DialogContent>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}
