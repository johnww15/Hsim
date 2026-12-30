import { describe, expect, it } from 'vitest';
import { Scheduler } from './scheduler';

function drain(scheduler: Scheduler, until: number): void {
  for (let event = scheduler.takeDue(until); event; event = scheduler.takeDue(until)) {
    event.run();
  }
}

describe('Scheduler', () => {
  it('runs events by time, then by the order they were scheduled', () => {
    const scheduler = new Scheduler();
    const order: string[] = [];
    scheduler.add(200, () => order.push('late'));
    scheduler.add(100, () => order.push('first at 100'));
    scheduler.add(100, () => order.push('second at 100'));

    drain(scheduler, 200);

    expect(order).toEqual(['first at 100', 'second at 100', 'late']);
  });

  it('leaves events that are not due yet', () => {
    const scheduler = new Scheduler();
    scheduler.add(100, () => {});

    expect(scheduler.takeDue(99)).toBeUndefined();
    expect(scheduler.takeDue(100)).toBeDefined();
  });

  it('never runs a cancelled event', () => {
    const scheduler = new Scheduler();
    const order: string[] = [];
    const id = scheduler.add(100, () => order.push('cancelled'));

    expect(scheduler.cancel(id)).toBe(true);
    expect(scheduler.cancel(id)).toBe(false);
    drain(scheduler, 100);
    expect(order).toEqual([]);
  });
});
