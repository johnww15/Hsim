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
import { threatOf, type Encounter } from '../../rules/fight';
import { ThreatIcon } from '../attackTimeline/ThreatIcon';

interface MechanicListProps {
  mechanics: Encounter['mechanics'];
  /** Says who an attack hits, for its icon. */
  encounter: Encounter;
  off: readonly string[];
  /** Pools cannot happen without the grid. */
  noGrid: boolean;
  /** Switches cannot move during a round. */
  locked: boolean;
  onSwitch: (id: string, on: boolean) => void;
}

export function MechanicList({
  mechanics,
  encounter,
  off,
  noGrid,
  locked,
  onSwitch,
}: MechanicListProps) {
  return (
    <>
      <p>
        {locked
          ? 'To change these, quit to setup.'
          : 'Untick an attack to leave it out of the next round.'}
      </p>
      <ul
        className="switches"
        data-tour="attacks"
      >
        {mechanics.map((entry) => {
          const { id, name, description, pool } = entry;
          return (
            <li key={id}>
              <ThreatIcon threat={threatOf(encounter, entry)} />
              <Checkbox
                label={noGrid && pool ? `${name} (needs the grid)` : name}
                aria-describedby={`mechanic-${id}`}
                checked={!off.includes(id) && !(noGrid && pool)}
                disabled={locked || (noGrid && pool !== undefined)}
                onChange={(_, data) => onSwitch(id, data.checked === true)}
              />
              <span id={`mechanic-${id}`}>{description}</span>
            </li>
          );
        })}
      </ul>
    </>
  );
}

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
          <DialogTitle>Mechanics</DialogTitle>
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
