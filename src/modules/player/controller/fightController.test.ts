import { describe, expect, it, vi } from 'vitest';
import { firstFight } from '../../encounters';
import { createFightController } from './fightController';

describe('fight controller', () => {
  it('tells the screen once per frame, however many events happened', () => {
    const controller = createFightController(firstFight);
    controller.start();
    const listener = vi.fn();
    controller.subscribe(listener);

    for (let i = 0; i < 30; i++) controller.frame(100);

    expect(listener).toHaveBeenCalledTimes(30);
  });

  it('limits how far one frame can jump', () => {
    const controller = createFightController(firstFight);
    controller.start();
    controller.frame(60_000);

    expect(controller.getSnapshot().now).toBe(100);
  });

  it('keeps old snapshots unchanged', () => {
    const controller = createFightController(firstFight);
    controller.start();
    const before = controller.getSnapshot();
    for (let i = 0; i < 20; i++) controller.frame(100);

    expect(before.units.tank!.health).toBe(1000);
    expect(controller.getSnapshot().units.tank!.health).toBe(850);
  });

  it('pauses, resumes and restarts', () => {
    const controller = createFightController(firstFight);
    controller.start();
    controller.frame(100);
    controller.togglePause();
    controller.frame(100);
    expect(controller.getSnapshot()).toMatchObject({ status: 'paused', now: 100 });

    controller.togglePause();
    controller.frame(100);
    expect(controller.getSnapshot()).toMatchObject({ status: 'running', now: 200 });

    controller.restart();
    expect(controller.getSnapshot()).toMatchObject({ status: 'running', now: 0 });
  });
});
