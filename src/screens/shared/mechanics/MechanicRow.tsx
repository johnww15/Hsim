import { Checkbox } from '@fluentui/react-components';
import { threatOf, type Encounter } from '@/rules/fight';
import { ThreatIcon } from '@/screens/shared/icons/ThreatIcon';

export interface MechanicRowProps {
  entry: Encounter['mechanics'][number];
  /** Says who an attack hits, for its icon. */
  encounter: Encounter;
  off: readonly string[];
  /** Switches cannot move during a round. */
  locked: boolean;
  onSwitch: (id: string, on: boolean) => void;
}

/** One mechanic: its icon, its switch and what it does. */
export function MechanicRow({ entry, encounter, off, locked, onSwitch }: MechanicRowProps) {
  const { id, name, description } = entry;
  return (
    <li>
      <ThreatIcon
        threat={threatOf(encounter, entry)}
        severity={entry.severity}
      />
      <Checkbox
        label={name}
        aria-describedby={`mechanic-${id}`}
        checked={!off.includes(id)}
        disabled={locked}
        onChange={(_, data) => onSwitch(id, data.checked === true)}
      />
      <span id={`mechanic-${id}`}>{description}</span>
    </li>
  );
}
