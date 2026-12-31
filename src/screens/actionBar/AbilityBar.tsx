import type { Ability } from '../../rules/casting';
import { shortOf } from '../../rules/combat';
import type { ClassProfile } from '../../content';
import type { Unit } from '../../rules/units';
import type { ActionBar } from '../../browser/saving/barStore';
import { AbilityButton } from './AbilityButton';
import { SlotPicker } from './SlotPicker';

interface AbilityBarProps {
  bar: ActionBar;
  /** Every ability on offer. */
  abilities: Ability[];
  looks: ClassProfile['looks'];
  hotkey: (slot: number) => string;
  caster: Unit;
  /** How many the fight's spells on the whole group reach. */
  groupSize: number;
  now: number;
  gcdMs: number;
  /** Slots cast during a round, and can be changed between rounds. */
  inProgress: boolean;
  /** How often each slot has been used. */
  presses: Record<number, number>;
  onUse: (slot: number) => void;
  onAssign: (slot: number, abilityId: string | null) => void;
}

export function AbilityBar(props: AbilityBarProps) {
  const {
    bar,
    abilities,
    looks,
    hotkey,
    caster,
    groupSize,
    now,
    gcdMs,
    inProgress,
    presses,
    onUse,
    onAssign,
  } = props;
  const gcdLeft = Math.max(0, caster.gcdEndsAt - now);
  const filled = bar.filter((id) => id !== null).length;

  return (
    <div className="abilities">
      {bar.map((abilityId, slot) => {
        const ability = abilities.find((entry) => entry.id === abilityId);
        const picker = (button: React.ReactElement) => (
          <SlotPicker
            abilities={abilities}
            looks={looks}
            bar={bar}
            canEmpty={!ability || filled > 1}
            onPick={(picked) => onAssign(slot, picked)}
          >
            {button}
          </SlotPicker>
        );
        const wrap = inProgress ? undefined : picker;

        if (!ability) {
          const empty = (
            <button
              type="button"
              className="ability ability-empty"
              aria-label={`Empty slot, key ${hotkey(slot)}`}
              disabled={inProgress}
            >
              <span className="ability-key">{hotkey(slot)}</span>
            </button>
          );
          return <div key={slot}>{wrap ? wrap(empty) : empty}</div>;
        }

        const cooldownMs = inProgress ? Math.max(0, (caster.cooldowns[ability.id] ?? 0) - now) : 0;
        const shared = ability.offGcd ? 0 : gcdLeft;
        // Show whichever wait ends last.
        const waiting =
          cooldownMs > shared ? cooldownMs / ability.cooldownMs : shared / (gcdMs || 1);
        return (
          <div key={slot}>
            <AbilityButton
              ability={ability}
              look={looks[ability.id]}
              abilities={abilities}
              groupSize={groupSize}
              hotkey={hotkey(slot)}
              waiting={inProgress ? waiting : 0}
              cooldownMs={cooldownMs}
              affordable={shortOf(caster, ability.cost) === null}
              queued={inProgress && caster.queued?.abilityId === ability.id}
              presses={presses[slot] ?? 0}
              onUse={inProgress ? () => onUse(slot) : undefined}
              wrap={wrap}
            />
          </div>
        );
      })}
    </div>
  );
}
