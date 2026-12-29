import {
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  DialogTrigger,
} from '@fluentui/react-components';

interface MechanicSwitchesProps {
  mechanics: { id: string; name: string }[];
  off: readonly string[];
  /** Switches cannot move during a round. */
  locked: boolean;
  onSwitch: (id: string, on: boolean) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function MechanicSwitches(props: MechanicSwitchesProps) {
  const { mechanics, off, locked, onSwitch, open, onOpenChange } = props;

  return (
    <Dialog
      open={open}
      onOpenChange={(_, data) => onOpenChange(data.open)}
    >
      <DialogTrigger disableButtonEnhancement>
        <Button appearance="subtle">Mechanics</Button>
      </DialogTrigger>
      <DialogSurface>
        <DialogBody>
          <DialogTitle>Mechanics</DialogTitle>
          <DialogContent>
            <p>
              {locked
                ? 'These can be changed before a round starts or after it ends.'
                : 'Untick an attack to leave it out of the next round.'}
            </p>
            <ul className="switches">
              {mechanics.map(({ id, name }) => (
                <li key={id}>
                  <Checkbox
                    label={name}
                    checked={!off.includes(id)}
                    disabled={locked}
                    onChange={(_, data) => onSwitch(id, data.checked === true)}
                  />
                </li>
              ))}
            </ul>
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
