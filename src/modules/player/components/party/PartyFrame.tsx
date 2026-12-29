import { STATUS_KINDS } from '../../../combat';
import type { ClassProfile } from '../../../encounters';
import { isAlive, type StatusEffect, type Unit } from '../../../entities';
import { Bar } from '../fight/Bar';
import { EffectSquare } from './EffectSquare';

interface PartyFrameProps {
  unit: Unit;
  /** Simulation time, to count effects down. */
  now: number;
  abilityName: (abilityId: string) => string;
  /** The chosen class, for where its effects sit and how they look. */
  profile: ClassProfile;
  selected: boolean;
  onSelect: (unitId: string) => void;
  /** Called with the unit under the pointer, or an empty string when it leaves. */
  onHover: (unitId: string) => void;
}

/** One ability can leave several effects on a unit. */
const keyOf = (effect: StatusEffect) => `${effect.id}-${effect.kind}-${effect.modifier?.stat}`;

/** Below this share of health a frame is marked, in words as well as looks. */
const LOW_HEALTH = 0.35;

export function PartyFrame({
  unit,
  now,
  abilityName,
  profile,
  selected,
  onSelect,
  onHover,
}: PartyFrameProps) {
  const alive = isAlive(unit);
  const low = alive && unit.health < unit.maxHealth * LOW_HEALTH;
  const dispellable = unit.effects.find((effect) => effect.dispellable);
  const squareOf = (effect: StatusEffect) => (
    <EffectSquare
      key={keyOf(effect)}
      effect={effect}
      name={abilityName(effect.id)}
      now={now}
      look={profile.looks[effect.id]}
    />
  );
  const harmful = unit.effects.filter((effect) => STATUS_KINDS[effect.kind].harmful);
  const helpful = unit.effects.filter((effect) => !STATUS_KINDS[effect.kind].harmful);
  const placed = profile.places.map((abilityId) =>
    helpful.find((effect) => effect.id === abilityId),
  );
  const others = helpful.filter((effect) => !placed.includes(effect));

  return (
    <button
      type="button"
      className={`party-frame${alive ? '' : ' party-frame-dead'}${low ? ' party-frame-low' : ''}`}
      aria-pressed={selected}
      onClick={() => onSelect(unit.id)}
      onPointerEnter={() => onHover(unit.id)}
      onPointerLeave={() => onHover('')}
    >
      {/* First, so the frame's accessible name starts with it. */}
      <span className="party-name">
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
      {/* The middle is left clear, for the player's own buffs later. */}
      {dispellable && <span className={`party-dispel effect-${dispellable.kind}`} />}
      <span className="party-buffs">
        {placed.map((effect, place) =>
          effect ? (
            squareOf(effect)
          ) : (
            <span
              key={profile.places[place]}
              className="effect-place"
            />
          ),
        )}
        {others.map(squareOf)}
      </span>
      <span className="party-debuffs">{harmful.map(squareOf)}</span>
    </button>
  );
}
