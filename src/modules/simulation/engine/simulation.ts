import { Scheduler } from '../scheduler/scheduler';
import { isFinished, type LifecycleState } from '../types/lifecycle';
import type { Context, Outcome, RecordedAction, Rules } from '../types/rules';
import { createRandom, type Random } from './random';

/** Guards against events that keep scheduling more work for the same instant. */
const MAX_EVENTS_PER_INSTANT = 10_000;

export class Simulation<State, Action> {
  private readonly rules: Rules<State, Action>;
  private readonly seed: number;
  private readonly scheduler = new Scheduler();
  private random!: Random;
  private context!: Context<State>;
  private actions: RecordedAction<Action>[] = [];
  /** Actions still to be played back. Null outside a replay. */
  private queued: RecordedAction<Action>[] | null = null;
  private currentStatus: LifecycleState = 'initialised';
  private time = 0;
  private currentSpeed = 1;
  private partialMs = 0;

  constructor(rules: Rules<State, Action>, seed: number) {
    this.rules = rules;
    this.seed = seed;
    this.prepare();
  }

  get status(): LifecycleState {
    return this.currentStatus;
  }

  get now(): number {
    return this.time;
  }

  get speed(): number {
    return this.currentSpeed;
  }

  get state(): Readonly<State> {
    return this.context.state;
  }

  get recording(): readonly RecordedAction<Action>[] {
    return this.actions;
  }

  start(): void {
    if (this.currentStatus !== 'ready') {
      return;
    }
    this.currentStatus = 'running';
    this.rules.start(this.context);
    this.runDueEvents(this.time);
  }

  pause(): void {
    if (this.currentStatus === 'running') {
      this.currentStatus = 'paused';
    }
  }

  resume(): void {
    if (this.currentStatus === 'paused') {
      this.currentStatus = 'running';
    }
  }

  /** Abandons the fight. It counts as failed and only a reset can follow. */
  stop(): void {
    if (this.currentStatus === 'running' || this.currentStatus === 'paused') {
      this.finish('failed');
    }
  }

  reset(): void {
    this.currentStatus = 'resetting';
    this.prepare();
  }

  setSpeed(speed: number): void {
    if (!Number.isFinite(speed) || speed <= 0) {
      throw new RangeError('Speed must be above zero.');
    }
    this.currentSpeed = speed;
  }

  /** Moves the fight forward by real elapsed time, scaled by the speed. */
  tick(realMs: number): void {
    if (this.currentStatus !== 'running') {
      return;
    }
    const total = this.partialMs + realMs * this.currentSpeed;
    const whole = Math.floor(total);
    this.partialMs = total - whole;
    this.advance(whole);
  }

  /** Moves the fight forward by simulation time, running events as they fall due. */
  advance(ms: number): void {
    if (!Number.isInteger(ms) || ms < 0) {
      throw new RangeError('Advance by whole milliseconds.');
    }
    if (this.currentStatus !== 'running') {
      return;
    }
    const target = this.time + ms;
    this.playQueued(target);
    this.runDueEvents(target);
    if (this.currentStatus === 'running') {
      this.time = target;
    }
  }

  /** Records and applies a player action. Ignored unless the fight is running. */
  dispatch(action: Action): boolean {
    if (this.currentStatus !== 'running' || this.queued) {
      return false;
    }
    this.apply(action);
    return true;
  }

  /**
   * Starts the fight again and applies recorded actions at their recorded
   * times. New actions are ignored until the next reset.
   */
  startReplay(recording: readonly RecordedAction<Action>[]): void {
    this.reset();
    this.start();
    this.queued = [...recording];
    this.playQueued(this.time);
  }

  private playQueued(until: number): void {
    while (this.queued?.[0] && this.queued[0].time <= until) {
      this.runDueEvents(this.queued[0].time);
      if (this.currentStatus !== 'running') {
        return;
      }
      const { time, action } = this.queued.shift()!;
      this.time = time;
      this.apply(action);
    }
  }

  private apply(action: Action): void {
    this.actions.push({ time: this.time, action });
    this.rules.applyAction(this.context, action);
    this.afterEvent();
    // Anything the action made due now runs before the next action.
    this.runDueEvents(this.time);
  }

  private afterEvent(): void {
    if (!isFinished(this.currentStatus)) {
      this.rules.afterEvent?.(this.context);
    }
  }

  private prepare(): void {
    this.scheduler.clear();
    this.random = createRandom(this.seed);
    this.actions = [];
    this.queued = null;
    this.time = 0;
    this.partialMs = 0;
    this.context = this.createContext(this.rules.createState());
    this.currentStatus = 'ready';
  }

  private createContext(state: State): Context<State> {
    const now = () => this.time;
    return {
      state,
      get now() {
        return now();
      },
      random: () => this.random(),
      schedule: (delay, run) => {
        if (!Number.isInteger(delay) || delay < 0) {
          throw new RangeError('Delay must be a whole number of milliseconds, zero or more.');
        }
        return this.scheduler.add(this.time + delay, run);
      },
      cancel: (id) => this.scheduler.cancel(id),
      end: (outcome) => this.finish(outcome),
    };
  }

  private runDueEvents(until: number): void {
    let atThisInstant = 0;
    while (!isFinished(this.currentStatus)) {
      const event = this.scheduler.takeDue(until);
      if (!event) {
        return;
      }
      atThisInstant = event.time === this.time ? atThisInstant + 1 : 1;
      if (atThisInstant > MAX_EVENTS_PER_INSTANT) {
        throw new Error(`Too many events at ${event.time} ms: an effect is probably looping.`);
      }
      this.time = event.time;
      event.run();
      this.afterEvent();
    }
  }

  private finish(outcome: Outcome): void {
    if (isFinished(this.currentStatus)) {
      return;
    }
    this.currentStatus = outcome;
    this.scheduler.clear();
  }
}
