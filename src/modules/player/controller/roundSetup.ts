import type { Encounter } from '../../encounters';
import { assignSlot, restoreBar, type ActionBar, type BarStore } from '../storage/barStore';
import type { SwitchStore } from '../storage/switchStore';

/**
 * What the player chooses before a round: the abilities on the action bar and
 * the mechanics switched off. Both are remembered.
 */
export function createRoundSetup(
  encounter: Encounter,
  barStore: BarStore,
  switchStore: SwitchStore,
) {
  const abilityIds = encounter.abilities.map((ability) => ability.id);
  let bar = restoreBar(barStore.load(), abilityIds);
  const switchable = encounter.mechanics.filter((entry) => entry.switchable);
  // A saved id that can no longer be switched is ignored.
  const saved = switchStore.load() ?? [];
  let off: readonly string[] = switchable
    .map((entry) => entry.id)
    .filter((id) => saved.includes(id));

  return {
    /** Every mechanic the player can switch, on or off. */
    switchable,
    bar: (): ActionBar => bar,
    off: () => off,
    /**
     * The encounter as the player set it up: the abilities on the bar, in their
     * usual order, and the mechanics left on.
     */
    encounter: (): Encounter => ({
      ...encounter,
      abilities: encounter.abilities.filter((ability) => bar.includes(ability.id)),
      mechanics: encounter.mechanics.filter((entry) => !off.includes(entry.id)),
    }),
    /** Returns whether anything changed. One ability always stays on the bar. */
    setSlot(slot: number, abilityId: string | null): boolean {
      const next = assignSlot(bar, slot, abilityId);
      if (next.every((id) => id === null)) {
        return false;
      }
      bar = next;
      barStore.save(bar);
      return true;
    },
    /** Returns whether anything changed. */
    setMechanic(id: string, on: boolean): boolean {
      if (!switchable.some((entry) => entry.id === id)) {
        return false;
      }
      const others = off.filter((other) => other !== id);
      off = on ? others : [...others, id];
      switchStore.save(off);
      return true;
    },
  };
}
