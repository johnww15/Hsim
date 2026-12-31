import {
  Button,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  DialogTrigger,
} from '@fluentui/react-components';
import { MechanicList, type MechanicListProps } from './MechanicList';

interface MechanicSwitchesProps extends MechanicListProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function MechanicSwitches({ open, onOpenChange, ...list }: MechanicSwitchesProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(_, data) => onOpenChange(data.open)}
    >
      <DialogSurface>
        <DialogBody>
          <DialogTitle>Boss</DialogTitle>
          <DialogContent>
            <MechanicList {...list} />
          </DialogContent>
          <DialogActions>
            <DialogTrigger disableButtonEnhancement>
              <Button appearance="primary">Done</Button>
            </DialogTrigger>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}
