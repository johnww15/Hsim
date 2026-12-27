import type { Unit } from '../../entities';
import { Bar } from './Bar';

interface PartyFrameProps {
  unit: Unit;
  selected: boolean;
  onSelect: (unitId: string) => void;
}

export function PartyFrame({ unit, selected, onSelect }: PartyFrameProps) {
  return (
    <button
      type="button"
      className="party-frame"
      aria-pressed={selected}
      onClick={() => onSelect(unit.id)}
    >
      <span>
        {unit.name}
        {selected && ' (target)'}
      </span>
      <Bar label={`${unit.name} health`} value={unit.health} max={unit.maxHealth} kind="health" />
    </button>
  );
}
