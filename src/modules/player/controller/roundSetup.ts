import { HEALER_CLASSES, type Encounter } from '../../encounters';
import type { GridSize } from '../../entities';
import { assignSlot, restoreBar, type ActionBar, type BarStores } from '../storage/barStore';
import type { ClassStore } from '../storage/classStore';
import type { GridStore } from '../storage/gridStore';
import type { SwitchStore } from '../storage/switchStore';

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
  const [own, ...others] = HEALER_CLASSES;
  /** The fight as written is played by the first class; the others bring their own. */
  const abilitiesOf = (classId: string) =>
    others.find((profile) => profile.id === classId)?.abilities ?? encounter.abilities;
  const guideOf = (classId: string) => {
    const tips = HEALER_CLASSES.find((profile) => profile.id === classId)!.tips;
    return encounter.guide && { ...encounter.guide, tips: [...tips, ...encounter.guide.tips] };
  };
  /** A class with resources of its own gives the healer those. */
  const unitsOf = (classId: string) => {
    const { resources } = HEALER_CLASSES.find((profile) => profile.id === classId)!;
    return encounter.units.map((unit) =>
      resources && unit.id === encounter.healerId ? { ...unit, resources } : unit,
    );
  };
  /** A saved class the game no longer has is ignored. */
  const saved = classStore.load();
  let classId = others.find((profile) => profile.id === saved)?.id ?? own!.id;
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

  let gridSize = gridStore.load() ?? encounter.gridSize;

  return {
    /** Every mechanic the player can switch, on or off. */
    switchable,
    classId: () => classId,
    /** Every ability of the chosen class, or of the class a replay was played with. */
    abilitiesOf,
    /** The bar of the chosen class, or of another. */
    bar: (id = classId): ActionBar => (id === classId ? bar : barOf(id)),
    setClass(id: string) {
      if (!HEALER_CLASSES.some((profile) => profile.id === id)) {
        return;
      }
      classId = id;
      bar = barOf(id);
      classStore.save(id);
    },
    off: () => off,
    gridSize: () => gridSize,
    /**
     * The encounter as the player set it up: the abilities on the bar, in their
     * usual order, the mechanics left on and the chosen grid.
     */
    encounter: (): Encounter => ({
      ...encounter,
      units: unitsOf(classId),
      gridSize,
      classId,
      guide: guideOf(classId),
      abilities: abilitiesOf(classId).filter((ability) => bar.includes(ability.id)),
      mechanics: encounter.mechanics.filter((entry) => !off.includes(entry.id)),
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
