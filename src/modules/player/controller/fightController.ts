import {
  createEncounterRules,
  type Encounter,
  type FightAction,
} from '../../encounters';
import type { RejectionReason } from '../../combat';
import type { Unit } from '../../entities';
import { Simulation, type LifecycleState } from '../../simulation';

/** A copy of the fight for the screen to draw. It never changes once made. */
export interface FightSnapshot {
  status: LifecycleState;
  now: number;
  units: Record<string, Unit>;
  /** The latest refused cast, so the screen can say why. */
  rejection: { time: number; reason: RejectionReason } | null;
}

export type FightController = ReturnType<typeof createFightController>;

/** Longest step for one frame, so a tab left in the background does not jump ahead. */
const MAX_FRAME_MS = 100;

/**
 * Sits between the simulation and the screen. The simulation can produce many
 * events in a frame; subscribers hear about them once.
 */
export function createFightController(encounter: Encounter, seed = 1) {
  const simulation = new Simulation(createEncounterRules(encounter), seed);
  const listeners = new Set<() => void>();
  let snapshot = takeSnapshot();

  function takeSnapshot(): FightSnapshot {
    const { units, events } = simulation.state;
    const refused = events.findLast((event) => event.type === 'castRejected');
    return {
      status: simulation.status,
      now: simulation.now,
      units: Object.fromEntries(Object.entries(units).map(([id, unit]) => [id, { ...unit }])),
      rejection: refused ? { time: refused.time, reason: refused.reason } : null,
    };
  }

  function publish(): void {
    snapshot = takeSnapshot();
    for (const listener of listeners) listener();
  }

  return {
    encounter,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => snapshot,
    frame(realMs: number) {
      if (simulation.status !== 'running') return;
      simulation.tick(Math.min(realMs, MAX_FRAME_MS));
      publish();
    },
    start() {
      simulation.start();
      publish();
    },
    cast(abilityId: string, targetId: string) {
      const action: FightAction = { type: 'cast', abilityId, targetId };
      if (simulation.dispatch(action)) publish();
    },
    togglePause() {
      if (simulation.status === 'paused') simulation.resume();
      else simulation.pause();
      publish();
    },
    restart() {
      simulation.reset();
      simulation.start();
      publish();
    },
  };
}
