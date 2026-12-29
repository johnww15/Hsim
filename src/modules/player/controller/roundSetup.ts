import type { Encounter } from '../../encounters';
import type { GridSize } from '../../entities';
import { assignSlot, restoreBar, type ActionBar, type BarStore } from '../storage/barStore';
import type { GridStore } from '../storage/gridStore';
import type { SwitchStore } from '../storage/switchStore';

/**
 * What the player chooses before a round: the abilities on the action bar, the
 * mechanics switched off and the size of the grid. All are remembered.
 */
export function createRoundSetup(
  encounter: Encounter,
  barStore: BarStore,
  switchStore: SwitchStore,
  gridStore: GridStore,
) {
  const abilityIds = encounter.abilities.map((ability) => ability.id);
  let bar = restoreBar(barStore.load(), abilityIds);
  const switchable = encounter.mechanics.filter((entry) => entry.switchable);
  // A saved id that can no longer be switched is ignored.
  const saved = switchStore.load() ?? [];
  let off: readonly string[] = switchable
    .map((entry) => entry.id)
    .filter((id) => saved.includes(id));

  let gridSize = gridStore.load() ?? encounter.gridSize;

  return {
    /** Every mechanic the player can switch, on or off. */
    switchable,
    bar: (): ActionBar => bar,
    off: () => off,
    gridSize: () => gridSize,
    /**
     * The encounter as the player set it up: the abilities on the bar, in their
     * usual order, the mechanics left on and the chosen grid.
     */
    encounter: (): Encounter => ({
      ...encounter,
      gridSize,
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
    setGridSize(size: GridSize) {
      gridSize = size;
      gridStore.save(size);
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
