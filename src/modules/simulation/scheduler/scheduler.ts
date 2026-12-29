export type EventId = number;

export interface ScheduledEvent {
  readonly id: EventId;
  readonly time: number;
  readonly run: () => void;
}

/**
 * Events ordered by time. Events due at the same time run in the order they
 * were scheduled, which keeps every run of a fight identical.
 */
export class Scheduler {
  private queue: ScheduledEvent[] = [];
  private nextId: EventId = 1;

  add(time: number, run: () => void): EventId {
    const id = this.nextId++;
    const later = this.queue.findIndex((event) => event.time > time);
    this.queue.splice(later === -1 ? this.queue.length : later, 0, { id, time, run });
    return id;
  }

  /** Returns false if the event already ran or was already cancelled. */
  cancel(id: EventId): boolean {
    const index = this.queue.findIndex((event) => event.id === id);
    if (index === -1) {
      return false;
    }
    this.queue.splice(index, 1);
    return true;
  }

  /** Removes and returns the next event due at or before `time`. */
  takeDue(time: number): ScheduledEvent | undefined {
    const next = this.queue[0];
    return next && next.time <= time ? this.queue.shift() : undefined;
  }

  clear(): void {
    this.queue = [];
  }
}
