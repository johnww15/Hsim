import { Fragment } from 'react';
import { STATUS_KINDS } from '../../combat';
import { isAlive, type Unit } from '../../entities';
import { Bar } from './Bar';

interface PartyFrameProps {
  unit: Unit;
  /** Simulation time, to count effects down. */
  now: number;
  abilityName: (abilityId: string) => string;
  selected: boolean;
  onSelect: (unitId: string) => void;
  /** Called with the unit under the pointer, or an empty string when it leaves. */
  onHover: (unitId: string) => void;
}

/** Below this share of health a frame is marked, in words as well as looks. */
const LOW_HEALTH = 0.35;

export function PartyFrame({ unit, now, abilityName, selected, onSelect, onHover }: PartyFrameProps) {
  const alive = isAlive(unit);
  const low = alive && unit.health < unit.maxHealth * LOW_HEALTH;

  return (
    <button
      type="button"
      className={`party-frame${alive ? '' : ' party-frame-dead'}${low ? ' party-frame-low' : ''}`}
      aria-pressed={selected}
      onClick={() => onSelect(unit.id)}
      onPointerEnter={() => onHover(unit.id)}
      onPointerLeave={() => onHover('')}
    >
      <span>
        {unit.name}
        {selected && ' (target)'}
        {low && <strong className="party-low"> LOW</strong>}
      </span>
      <Bar
        label={`${unit.name} health`}
        value={unit.health}
        max={unit.maxHealth}
        text={alive ? undefined : 'Dead'}
        shield={unit.effects.reduce(
          (total, effect) => total + (STATUS_KINDS[effect.kind].absorbs ? effect.remaining : 0),
          0,
        )}
        kind="health"
      />
      {/* Always present, so frames do not move under the pointer. */}
      <span className="party-effects">
        {unit.effects.map((effect, index) => (
          <Fragment key={`${effect.id}-${effect.kind}-${effect.modifier?.stat}`}>
            {index > 0 && ' · '}
            <span className={STATUS_KINDS[effect.kind].harmful ? 'party-debuff' : undefined}>
              {STATUS_KINDS[effect.kind].harmful && '⚠ '}
              {abilityName(effect.id)} {Math.ceil((effect.expiresAt - now) / 1000)}s
            </span>
          </Fragment>
        ))}
      </span>
    </button>
  );
}
