import type { Random } from '../engine/random';
import type { EventId } from '../scheduler/scheduler';

export type Outcome = 'completed' | 'failed';

/** What the rules of a fight can see and do. Times are in simulation milliseconds. */
export interface Context<State> {
  readonly state: State;
  readonly now: number;
  readonly random: Random;
  schedule(delay: number, run: () => void): EventId;
  cancel(id: EventId): boolean;
  end(outcome: Outcome): void;
}

/**
 * A fight, as the engine sees it. Rules must keep all changing data in `State`,
 * otherwise a reset or replay would not start clean.
 */
export interface Rules<State, Action> {
  createState(): State;
  start(context: Context<State>): void;
  applyAction(context: Context<State>, action: Action): void;
  /** Runs after every action and scheduled event, to see whether the fight is over. */
  afterEvent?(context: Context<State>): void;
}

/** Actions must be plain data so they can be saved and replayed. */
export interface RecordedAction<Action> {
  readonly time: number;
  readonly action: Action;
}
