import { isAlive, type Unit } from '../../entities';
import { Bar } from './Bar';

interface PartyFrameProps {
  unit: Unit;
  selected: boolean;
  onSelect: (unitId: string) => void;
}

export function PartyFrame({ unit, selected, onSelect }: PartyFrameProps) {
  const alive = isAlive(unit);

  return (
    <button
      type="button"
      className={`party-frame${alive ? '' : ' party-frame-dead'}`}
      aria-pressed={selected}
      onClick={() => onSelect(unit.id)}
    >
      <span>
        {unit.name}
        {selected && ' (target)'}
      </span>
      <Bar
        label={`${unit.name} health`}
        value={unit.health}
        max={unit.maxHealth}
        text={alive ? undefined : 'Dead'}
        kind="health"
      />
    </button>
  );
}
