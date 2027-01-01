import { healingAbsorb, STATUS_KINDS } from '@/rules/combat';
import type { ClassProfile } from '@/content';
import { isAlive, type StatusEffect, type Unit } from '@/rules/units';
import { Bar } from '@/screens/shared/bars/Bar';
import { EffectSquare } from './EffectSquare';
import { RoleIcon } from './RoleIcon';

interface GroupFrameProps {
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

export function GroupFrame({
  unit,
  now,
  abilityName,
  profile,
  selected,
  onSelect,
  onHover,
}: GroupFrameProps) {
  const alive = isAlive(unit);
  const low = alive && unit.health < unit.maxHealth * LOW_HEALTH;
  const dispellable = unit.effects.find((effect) => effect.dispellable);
  const absorbed = healingAbsorb(unit);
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
  // Buffs for casting are shown by the resource bar, so they are not taken for healing.
  const helpful = unit.effects.filter(
    (effect) => !STATUS_KINDS[effect.kind].harmful && !STATUS_KINDS[effect.kind].casting,
  );
  const placed = profile.places.map((abilityId) =>
    helpful.find((effect) => effect.id === abilityId),
  );
  const others = helpful.filter((effect) => !placed.includes(effect));

  return (
    <button
      type="button"
      className={`group-frame${alive ? '' : ' group-frame-dead'}${low ? ' group-frame-low' : ''}`}
      aria-pressed={selected}
      onClick={() => onSelect(unit.id)}
      onPointerEnter={() => onHover(unit.id)}
      onPointerLeave={() => onHover('')}
    >
      {/* First, so the frame's accessible name starts with it. */}
      <span className="group-name">
        {unit.name}
        {selected && ' (target)'}
        {low && <strong className="group-low"> LOW</strong>}
        {unit.role && <RoleIcon role={unit.role} />}
      </span>
      <Bar
        label={`${unit.name} health`}
        value={unit.health}
        max={unit.maxHealth}
        text={
          !alive
            ? 'Dead'
            : absorbed > 0
              ? `${Math.round(unit.health)} / ${unit.maxHealth} (-${Math.ceil(absorbed)})`
              : undefined
        }
        healAbsorb={absorbed}
        shield={unit.effects.reduce(
          (total, effect) => total + (STATUS_KINDS[effect.kind].absorbs ? effect.remaining : 0),
          0,
        )}
        kind="health"
      />
      {/* The middle is left clear, for the player's own buffs later. */}
      {dispellable && <span className={`group-dispel effect-${dispellable.kind}`} />}
      <span className="group-buffs">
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
      <span className="group-debuffs">{harmful.map(squareOf)}</span>
    </button>
  );
}
