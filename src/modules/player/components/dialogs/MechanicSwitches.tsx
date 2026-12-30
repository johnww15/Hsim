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
  mechanics: { id: string; name: string; pool?: object }[];
  off: readonly string[];
  /** Pools cannot happen without the grid. */
  noGrid: boolean;
  /** Switches cannot move during a round. */
  locked: boolean;
  onSwitch: (id: string, on: boolean) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function MechanicSwitches(props: MechanicSwitchesProps) {
  const { mechanics, off, noGrid, locked, onSwitch, open, onOpenChange } = props;

  return (
    <Dialog
      open={open}
      onOpenChange={(_, data) => onOpenChange(data.open)}
    >
      <DialogSurface>
        <DialogBody>
          <DialogTitle>Mechanics</DialogTitle>
          <DialogContent>
            <p>
              {locked
                ? 'To change these, quit to setup.'
                : 'Untick an attack to leave it out of the next round.'}
            </p>
            <ul className="switches">
              {mechanics.map(({ id, name, pool }) => (
                <li key={id}>
                  <Checkbox
                    label={noGrid && pool ? `${name} (needs the grid)` : name}
                    checked={!off.includes(id) && !(noGrid && pool)}
                    disabled={locked || (noGrid && pool !== undefined)}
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
