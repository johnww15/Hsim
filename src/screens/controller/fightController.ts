import type { Direction } from '../../rules/combat';
import {
  createEncounterRules,
  refusalsIn,
  type Attempt,
  type Encounter,
  type FightAction,
} from '../../rules/fight';
import { DEFAULT_CLASS, firstBoss, type BossProfile } from '../../content';
import { isFinished, Simulation } from '../../rules/clock';
import { createMemoryAttemptStore, type AttemptStore } from '../../browser/saving/attemptStore';
import { createMemoryBarStore, type BarStores } from '../../browser/saving/barStore';
import { createMemoryBossStore, type BossStore } from '../../browser/saving/bossStore';
import { createMemoryClassStore, type ClassStore } from '../../browser/saving/classStore';
import {
  createMemoryGridStore,
  type GridChoice,
  type GridStore,
} from '../../browser/saving/gridStore';
import { createMemorySwitchStore, type SwitchStore } from '../../browser/saving/switchStore';
import { createRoundSetup } from './roundSetup';
import { takeSnapshot, type FightReport } from './snapshot';

export type { FightReport, FightSnapshot } from './snapshot';

export type FightController = ReturnType<typeof createFightController>;

/** Each attempt gets its own surprises. The seed is saved, so a replay matches. */
const randomSeed = () => Math.floor(Math.random() * 2 ** 31);

/** Longest step for one frame, so a tab left in the background does not jump ahead. */
const MAX_FRAME_MS = 100;

/**
 * Sits between the simulation and the screen. The simulation can produce many
 * events in a frame; subscribers hear about them once.
 */
export function createFightController(
  /** The bosses on offer, or one fight to play as the first boss. */
  fight: Encounter | readonly BossProfile[],
  store: AttemptStore = createMemoryAttemptStore(),
  nextSeed: () => number = randomSeed,
  barStores: BarStores = createMemoryBarStore(),
  switchStore: SwitchStore = createMemorySwitchStore(),
  gridStore: GridStore = createMemoryGridStore(),
  classStore: ClassStore = createMemoryClassStore(),
  bossStore: BossStore = createMemoryBossStore(),
) {
  const bosses: readonly BossProfile[] =
    'units' in fight ? [{ ...firstBoss, encounter: fight }] : fight;
  // A saved boss the game no longer has is ignored.
  let boss = bosses.find((entry) => entry.id === bossStore.load()) ?? bosses[0]!;
  const setUp = () =>
    createRoundSetup(boss.encounter, barStores, switchStore, gridStore, classStore);
  /** Kept from one fight to the next. */
  let speed = 1;
  const createSimulation = (from: Encounter, withSeed: number) => {
    const created = new Simulation(createEncounterRules(from), withSeed);
    created.setSpeed(speed);
    return created;
  };

  let round = setUp();
  /** The class a fight was set up for. One as written is the default's. */
  const classOf = (from: Encounter) => from.classId ?? DEFAULT_CLASS.id;

  let seed = nextSeed();
  let shown = round.encounter();
  let simulation = createSimulation(shown, seed);
  let replayed: Attempt | null = null;
  let lastAttempt = store.load();
  /** The screen a replay was started from, to go back to. */
  let behind: { simulation: typeof simulation; shown: Encounter } | null = null;
  const listeners = new Set<() => void>();
  const snap = () => {
    // A replay shows the bar of the class it was played with.
    const classId = replayed ? classOf(shown) : round.classId();
    return takeSnapshot(simulation, {
      speed,
      replayed,
      encounter: shown,
      canReplay: lastAttempt !== null,
      classId,
      bossId: boss.id,
      abilities: round.abilitiesOf(classId),
      bar: round.bar(classId),
      off: round.off(),
      grid: round.grid(),
    });
  };
  let snapshot = snap();

  function publish(): void {
    snapshot = snap();
    for (const listener of listeners) {
      listener();
    }
  }

  /** Saves a fight the player has just finished. Replays are not saved again. */
  function saveIfFinished(): void {
    if (!isFinished(simulation.status) || replayed) {
      return;
    }
    lastAttempt = {
      version: 16,
      seed,
      encounter: shown,
      actions: [...simulation.recording],
      refused: refusalsIn(simulation.state.events),
    };
    store.save(lastAttempt);
  }

  /** Publishes after a change that may have ended the fight. */
  function update(change: () => void): void {
    const wasOver = isFinished(simulation.status);
    change();
    if (!wasOver) {
      saveIfFinished();
    }
    publish();
  }

  const betweenRounds = () => simulation.status !== 'running' && simulation.status !== 'paused';

  /** A round not yet started picks up a change at once. */
  function applySetup(): void {
    if (simulation.status === 'ready') {
      shown = round.encounter();
      simulation = createSimulation(shown, seed);
    }
    publish();
  }

  function endReplay(): void {
    if (!behind) {
      return;
    }
    ({ simulation, shown } = behind);
    simulation.setSpeed(speed);
    behind = null;
    replayed = null;
    publish();
  }

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => snapshot,
    report: (): FightReport => ({
      events: simulation.state.events,
      encounter: shown,
      abilities: round.abilitiesOf(classOf(shown)),
    }),
    /** Changes healer class between rounds. */
    setClass(classId: string) {
      if (betweenRounds()) {
        round.setClass(classId);
        applySetup();
      }
    },
    /** Changes the bar between rounds. */
    setSlot(slot: number, abilityId: string | null) {
      if (betweenRounds() && round.setSlot(slot, abilityId)) {
        applySetup();
      }
    },
    bosses,
    /** The chosen boss's mechanics that can be switched. */
    get switchable() {
      return round.switchable;
    },
    /** Changes boss between rounds. */
    setBoss(id: string) {
      const next = bosses.find((entry) => entry.id === id);
      if (next && betweenRounds()) {
        boss = next;
        bossStore.save(id);
        // Each fight has its own attacks, so the setup is read afresh.
        round = setUp();
        applySetup();
      }
    },
    /** Changes the grid between rounds. */
    setGrid(choice: GridChoice) {
      if (betweenRounds()) {
        round.setGrid(choice);
        applySetup();
      }
    },
    /** Switches a mechanic on or off between rounds. */
    setMechanic(id: string, on: boolean) {
      if (betweenRounds() && round.setMechanic(id, on)) {
        applySetup();
      }
    },
    frame(realMs: number) {
      if (simulation.status !== 'running') {
        return;
      }
      update(() => simulation.tick(Math.min(realMs, MAX_FRAME_MS)));
      if (replayed && isFinished(simulation.status)) {
        endReplay();
      }
    },
    start() {
      update(() => simulation.start());
    },
    cast(abilityId: string, targetId: string) {
      const action: FightAction = { type: 'cast', abilityId, targetId };
      update(() => simulation.dispatch(action));
    },
    setSpeed(next: number) {
      simulation.setSpeed(next);
      speed = next;
      publish();
    },
    move(direction: Direction) {
      // With no grid, a movement key must not stop a cast.
      if (shown.noGrid) {
        return;
      }
      const action: FightAction = { type: 'move', direction };
      update(() => simulation.dispatch(action));
    },
    togglePause() {
      if (simulation.status === 'paused') {
        simulation.resume();
      } else {
        simulation.pause();
      }
      publish();
    },
    /** Starts a new attempt that the player controls. */
    restart() {
      behind = null;
      replayed = null;
      shown = round.encounter();
      seed = nextSeed();
      simulation = createSimulation(shown, seed);
      update(() => simulation.start());
    },
    /** Leaves the round, or its result, for the screen before a fight. */
    toSetup() {
      behind = null;
      replayed = null;
      shown = round.encounter();
      seed = nextSeed();
      simulation = createSimulation(shown, seed);
      publish();
    },
    watchReplay() {
      const attempt = lastAttempt;
      if (!attempt) {
        return;
      }
      behind ??= { simulation, shown };
      replayed = attempt;
      shown = attempt.encounter;
      simulation = createSimulation(attempt.encounter, attempt.seed);
      simulation.startReplay(attempt.actions);
      publish();
    },
    endReplay,
  };
}
