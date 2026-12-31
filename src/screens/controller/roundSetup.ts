import { classById, DEFAULT_CLASS } from '../../content';
import { categoryOf, type Encounter } from '../../rules/fight';
import {
  assignSlot,
  restoreBar,
  type ActionBar,
  type BarStores,
} from '../../browser/saving/barStore';
import type { ClassStore } from '../../browser/saving/classStore';
import type { GridChoice, GridStore } from '../../browser/saving/gridStore';
import type { SwitchStore } from '../../browser/saving/switchStore';

/**
 * What the player chooses before a round: the abilities on the action bar, the
 * mechanics switched off and the size of the grid. All are remembered.
 */
export function createRoundSetup(
  encounter: Encounter,
  barStores: BarStores,
  switchStore: SwitchStore,
  gridStore: GridStore,
  classStore: ClassStore,
) {
  /** The default class plays the fight as written; the others bring their own. */
  const abilitiesOf = (classId: string) =>
    classId === DEFAULT_CLASS.id ? encounter.abilities : classById(classId)!.abilities;
  /** A class with resources of its own gives the healer those. */
  const unitsOf = (classId: string) => {
    const { resources } = classById(classId)!;
    return encounter.units.map((unit) =>
      resources && unit.id === encounter.healerId ? { ...unit, resources } : unit,
    );
  };
  /** A saved class the game no longer has is ignored. */
  const saved = classStore.load();
  let classId = classById(saved ?? '')?.id ?? DEFAULT_CLASS.id;
  const barOf = (id: string) =>
    restoreBar(
      barStores(id).load(),
      abilitiesOf(id).map((ability) => ability.id),
    );
  let bar = barOf(classId);
  const switchable = encounter.mechanics.filter((entry) => entry.switchable);
  // A saved id that can no longer be switched is ignored.
  const savedOff = switchStore.load() ?? [];
  let off: readonly string[] = switchable
    .map((entry) => entry.id)
    .filter((id) => savedOff.includes(id));

  let grid: GridChoice = gridStore.load() ?? encounter.gridSize;

  return {
    /** Every mechanic the player can switch, on or off. */
    switchable,
    classId: () => classId,
    /** Every ability of the chosen class, or of the class a replay was played with. */
    abilitiesOf,
    /** The bar of the chosen class, or of another. */
    bar: (id = classId): ActionBar => (id === classId ? bar : barOf(id)),
    setClass(id: string) {
      if (!classById(id)) {
        return;
      }
      classId = id;
      bar = barOf(id);
      classStore.save(id);
    },
    off: () => off,
    grid: () => grid,
    /**
     * The encounter as the player set it up: the abilities on the bar, in their
     * usual order, the mechanics left on and the chosen grid. With no grid there are no pools.
     */
    encounter: (): Encounter => ({
      ...encounter,
      units: unitsOf(classId),
      gridSize: grid === 'off' ? encounter.gridSize : grid,
      noGrid: grid === 'off' || undefined,
      classId,
      abilities: abilitiesOf(classId).filter((ability) => bar.includes(ability.id)),
      mechanics: encounter.mechanics.filter(
        (entry) => !off.includes(entry.id) && !(grid === 'off' && categoryOf(entry).needsGrid),
      ),
    }),
    /** Returns whether anything changed. One ability always stays on the bar. */
    setSlot(slot: number, abilityId: string | null): boolean {
      const next = assignSlot(bar, slot, abilityId);
      if (next.every((id) => id === null)) {
        return false;
      }
      bar = next;
      barStores(classId).save(bar);
      return true;
    },
    setGrid(choice: GridChoice) {
      grid = choice;
      gridStore.save(choice);
    },
    /** Returns whether anything changed. */
    setMechanic(id: string, on: boolean): boolean {
      if (!switchable.some((entry) => entry.id === id)) {
        return false;
      }
      const others = off.filter((other) => other !== id);
      off = on ? others : [...others, id];
      // What was switched off on other bosses stays saved.
      const elsewhere = (switchStore.load() ?? []).filter(
        (other) => !switchable.some((entry) => entry.id === other),
      );
      switchStore.save([...elsewhere, ...off]);
      return true;
    },
  };
}
