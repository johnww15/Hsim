import type { Ability } from '../../abilities';
import type { CombatEvent, Direction, Pool, RejectionReason } from '../../combat';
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
import {
  assignSlot,
  createMemoryBarStore,
  restoreBar,
  type ActionBar,
  type BarStore,
} from '../storage/barStore';
import { createMemorySwitchStore, type SwitchStore } from '../storage/switchStore';

/** A copy of the fight for the screen to draw. It never changes once made. */
export interface FightSnapshot {
  status: LifecycleState;
  now: number;
  speed: number;
  units: Record<string, Unit>;
  enraged: boolean;
  pools: Pool[];
  /** The latest refused cast, so the screen can say why. */
  rejection: { time: number; reason: RejectionReason } | null;
  /** The encounter being shown, which during a replay is the saved one. */
  encounter: Encounter;
  replaying: boolean;
  canReplay: boolean;
  /** The player's action bar. Its abilities make up the next round. */
  bar: ActionBar;
  /** Mechanics the player has switched off for the next round. */
  off: readonly string[];
  /** Casts from the replayed attempt that were no longer possible. */
  skipped: Refusal[];
}

/** What the results screen is worked out from. */
export interface FightReport {
  events: readonly CombatEvent[];
  encounter: Encounter;
  /** Every ability, so a replay of another setup can still be named. */
  abilities: readonly Ability[];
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
  barStore: BarStore = createMemoryBarStore(),
  switchStore: SwitchStore = createMemorySwitchStore(),
) {
  /** Kept from one fight to the next. */
  let speed = 1;
  const createSimulation = (from: Encounter, withSeed: number) => {
    const created = new Simulation(createEncounterRules(from), withSeed);
    created.setSpeed(speed);
    return created;
  };

  const abilityIds = encounter.abilities.map((ability) => ability.id);
  let bar = restoreBar(barStore.load(), abilityIds);
  const switchable = encounter.mechanics.filter((entry) => entry.switchable);
  // A saved id that can no longer be switched is ignored.
  const saved = switchStore.load() ?? [];
  let off: readonly string[] = switchable
    .map((entry) => entry.id)
    .filter((id) => saved.includes(id));
  /**
   * The encounter as the player set it up: the abilities on the bar, in their
   * usual order, and the mechanics left on.
   */
  const setUp = (): Encounter => ({
    ...encounter,
    abilities: encounter.abilities.filter((ability) => bar.includes(ability.id)),
    mechanics: encounter.mechanics.filter((entry) => !off.includes(entry.id)),
  });

  let seed = nextSeed();
  let shown = setUp();
  let simulation = createSimulation(shown, seed);
  let replayed: Attempt | null = null;
  let lastAttempt = store.load();
  const listeners = new Set<() => void>();
  let snapshot = takeSnapshot();

  function takeSnapshot(): FightSnapshot {
    const { units, events, enraged, pools } = simulation.state;
    const refused = events.findLast((event) => event.type === 'castRejected');
    return {
      status: simulation.status,
      now: simulation.now,
      speed,
      enraged,
      pools: [...pools],
      units: Object.fromEntries(
        Object.entries(units).map(([id, unit]) => [
          id,
          {
            ...unit,
            cooldowns: { ...unit.cooldowns },
            effects: unit.effects.map((effect) => ({ ...effect })),
          },
        ]),
      ),
      rejection: refused ? { time: refused.time, reason: refused.reason } : null,
      encounter: shown,
      replaying: replayed !== null,
      canReplay: lastAttempt !== null,
      bar,
      off,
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
      version: 2,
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

  const betweenRounds = () => simulation.status !== 'running' && simulation.status !== 'paused';

  /** A round not yet started picks up a change at once. */
  function applySetup(): void {
    if (simulation.status === 'ready') {
      shown = setUp();
      simulation = createSimulation(shown, seed);
    }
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
      abilities: encounter.abilities,
    }),
    /** Every ability on offer, whatever is on the bar. */
    abilities: encounter.abilities,
    /** Changes the bar between rounds. One ability always stays on it. */
    setSlot(slot: number, abilityId: string | null) {
      if (!betweenRounds()) return;
      const next = assignSlot(bar, slot, abilityId);
      if (next.every((id) => id === null)) return;
      bar = next;
      barStore.save(bar);
      applySetup();
    },
    /** Every mechanic the player can switch, on or off. */
    switchable,
    /** Switches a mechanic on or off between rounds. */
    setMechanic(id: string, on: boolean) {
      if (!betweenRounds() || !switchable.some((entry) => entry.id === id)) return;
      off = on ? off.filter((other) => other !== id) : [...off.filter((other) => other !== id), id];
      switchStore.save(off);
      applySetup();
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
    move(direction: Direction) {
      const action: FightAction = { type: 'move', direction };
      update(() => simulation.dispatch(action));
    },
    togglePause() {
      if (simulation.status === 'paused') simulation.resume();
      else simulation.pause();
      publish();
    },
    /** Starts a new attempt that the player controls. */
    restart() {
      replayed = null;
      shown = setUp();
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
