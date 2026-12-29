import type { RejectionReason } from '../../combat';
import {
  createEncounterRules,
  refusalsIn,
  skippedCasts,
  type Attempt,
  type Encounter,
  type FightAction,
  type Refusal,
} from '../../encounters';
import type { Unit } from '../../entities';
import { isFinished, Simulation, type LifecycleState } from '../../simulation';
import { createMemoryAttemptStore, type AttemptStore } from '../storage/attemptStore';

/** A copy of the fight for the screen to draw. It never changes once made. */
export interface FightSnapshot {
  status: LifecycleState;
  now: number;
  speed: number;
  units: Record<string, Unit>;
  enraged: boolean;
  /** The latest refused cast, so the screen can say why. */
  rejection: { time: number; reason: RejectionReason } | null;
  /** The encounter being shown, which during a replay is the saved one. */
  encounter: Encounter;
  replaying: boolean;
  canReplay: boolean;
  /** Abilities picked for the next round the player starts. */
  chosen: string[];
  /** Casts from the replayed attempt that were no longer possible. */
  skipped: Refusal[];
}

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
  encounter: Encounter,
  store: AttemptStore = createMemoryAttemptStore(),
  nextSeed: () => number = randomSeed,
) {
  /** Kept from one fight to the next. */
  let speed = 1;
  const createSimulation = (from: Encounter, withSeed: number) => {
    const created = new Simulation(createEncounterRules(from), withSeed);
    created.setSpeed(speed);
    return created;
  };

  let chosen = encounter.abilities.map((ability) => ability.id);
  /** The encounter with only the picked abilities, in their usual order. */
  const withChosen = (): Encounter => ({
    ...encounter,
    abilities: encounter.abilities.filter((ability) => chosen.includes(ability.id)),
  });

  let seed = nextSeed();
  let simulation = createSimulation(encounter, seed);
  let shown = encounter;
  let replayed: Attempt | null = null;
  let lastAttempt = store.load();
  const listeners = new Set<() => void>();
  let snapshot = takeSnapshot();

  function takeSnapshot(): FightSnapshot {
    const { units, events, enraged } = simulation.state;
    const refused = events.findLast((event) => event.type === 'castRejected');
    return {
      status: simulation.status,
      now: simulation.now,
      speed,
      enraged,
      units: Object.fromEntries(Object.entries(units).map(([id, unit]) => [id, { ...unit, cooldowns: { ...unit.cooldowns }, effects: unit.effects.map((effect) => ({ ...effect })) }])),
      rejection: refused ? { time: refused.time, reason: refused.reason } : null,
      encounter: shown,
      replaying: replayed !== null,
      canReplay: lastAttempt !== null,
      chosen,
      skipped: replayed ? skippedCasts(replayed, events) : [],
    };
  }

  function publish(): void {
    snapshot = takeSnapshot();
    for (const listener of listeners) listener();
  }

  /** Saves a fight the player has just finished. Replays are not saved again. */
  function saveIfFinished(): void {
    if (!isFinished(simulation.status) || replayed) return;
    lastAttempt = {
      version: 1,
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
    if (!wasOver) saveIfFinished();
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
    /** Every ability on offer, whatever is picked. Its order gives the keys. */
    abilities: encounter.abilities,
    /** A round already under way keeps the abilities it started with. */
    chooseAbilities(abilityIds: string[]) {
      if (abilityIds.length === 0) return;
      chosen = abilityIds;
      if (simulation.status === 'ready') {
        shown = withChosen();
        simulation = createSimulation(shown, seed);
      }
      publish();
    },
    frame(realMs: number) {
      if (simulation.status !== 'running') return;
      update(() => simulation.tick(Math.min(realMs, MAX_FRAME_MS)));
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
    togglePause() {
      if (simulation.status === 'paused') simulation.resume();
      else simulation.pause();
      publish();
    },
    /** Starts a new attempt that the player controls. */
    restart() {
      replayed = null;
      shown = withChosen();
      seed = nextSeed();
      simulation = createSimulation(shown, seed);
      update(() => simulation.start());
    },
    watchReplay() {
      const attempt = lastAttempt;
      if (!attempt) return;
      replayed = attempt;
      shown = attempt.encounter;
      simulation = createSimulation(attempt.encounter, attempt.seed);
      simulation.startReplay(attempt.actions);
      publish();
    },
  };
}
