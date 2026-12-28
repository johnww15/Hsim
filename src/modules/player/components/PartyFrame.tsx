import { isAlive, type Unit } from '../../entities';
import { Bar } from './Bar';

interface PartyFrameProps {
  unit: Unit;
  selected: boolean;
  onSelect: (unitId: string) => void;
  /** Called with the unit under the pointer, or an empty string when it leaves. */
  onHover: (unitId: string) => void;
}

export function PartyFrame({ unit, selected, onSelect, onHover }: PartyFrameProps) {
  const alive = isAlive(unit);

  return (
    <button
      type="button"
      className={`party-frame${alive ? '' : ' party-frame-dead'}`}
      aria-pressed={selected}
      onClick={() => onSelect(unit.id)}
      onPointerEnter={() => onHover(unit.id)}
      onPointerLeave={() => onHover('')}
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
