import { describe, expect, it, vi } from 'vitest';
import { firstFight } from '../../content';
import { createMemoryAttemptStore } from '../../browser/saving/attemptStore';
import { createFightController, type FightController } from './fightController';

describe('fight controller', () => {
  it('tells the screen once per frame, however many events happened', () => {
    const controller = createFightController(firstFight);
    controller.start();
    const listener = vi.fn();
    controller.subscribe(listener);

    for (let i = 0; i < 30; i++) {
      controller.frame(100);
    }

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
    for (let i = 0; i < 20; i++) {
      controller.frame(100);
    }

    expect(before.units.tank!.health).toBe(10_000);
    expect(controller.getSnapshot().units.tank!.health).toBe(9390);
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

/** Heals a few times at uneven moments, then lets the tank die. */
function playToTheEnd(controller: FightController) {
  controller.start();
  for (let frame = 0; controller.getSnapshot().status === 'running'; frame++) {
    if (frame === 31 || frame === 33 || frame === 70) {
      controller.cast('heal', 'tank');
    }
    controller.frame(16.7);
  }
  return controller.getSnapshot();
}

describe('replay', () => {
  it('gives each attempt its own seed and saves it', () => {
    let seed = 40;
    const store = createMemoryAttemptStore();
    const controller = createFightController(firstFight, store, () => ++seed);
    playToTheEnd(controller);
    expect(store.load()?.seed).toBe(41);

    controller.restart();
    while (controller.getSnapshot().status === 'running') {
      controller.frame(100);
    }
    expect(store.load()?.seed).toBe(42);
  });

  it('ends exactly as the attempt did, even at another frame rate', () => {
    const controller = createFightController(firstFight);
    const original = playToTheEnd(controller);
    expect(original).toMatchObject({ status: 'failed', canReplay: true, replaying: false });

    controller.watchReplay();
    // The last thing shown of the replay itself, before the screen goes back.
    let replay = controller.getSnapshot();
    const stop = controller.subscribe(() => {
      const next = controller.getSnapshot();
      replay = next.replaying ? next : replay;
    });
    while (controller.getSnapshot().replaying) {
      controller.frame(33.3);
    }
    stop();

    expect(replay).toMatchObject({ status: 'failed', replaying: true, skipped: [] });
    expect(replay.now).toBe(original.now);
    expect(replay.units).toEqual(original.units);
  });

  it('goes back to the fight it was watched from, however it ends', () => {
    const controller = createFightController(firstFight);
    const original = playToTheEnd(controller);

    controller.watchReplay();
    controller.frame(100);
    controller.togglePause();
    controller.endReplay();
    expect(controller.getSnapshot()).toEqual(original);

    controller.watchReplay();
    while (controller.getSnapshot().status === 'running') {
      controller.frame(100);
    }
    expect(controller.getSnapshot()).toEqual(original);
  });

  it('ignores casts made while watching', () => {
    const controller = createFightController(firstFight);
    playToTheEnd(controller);
    controller.watchReplay();
    controller.cast('heal', 'tank');

    expect(controller.getSnapshot().units.healer!.casting).toBeNull();
  });

  it('is available after reloading the page', () => {
    const store = createMemoryAttemptStore();
    playToTheEnd(createFightController(firstFight, store));

    expect(createFightController(firstFight, store).getSnapshot().canReplay).toBe(true);
  });

  it('is not offered for an unfinished attempt', () => {
    const controller = createFightController(firstFight);
    controller.start();
    controller.frame(100);
    controller.restart();

    expect(controller.getSnapshot().canReplay).toBe(false);
  });
});

describe('speed', () => {
  it('scales the fight and is kept for the next one', () => {
    const controller = createFightController(firstFight);
    controller.setSpeed(0.5);
    controller.start();
    controller.frame(100);
    expect(controller.getSnapshot().now).toBe(50);

    controller.restart();
    controller.frame(100);
    expect(controller.getSnapshot()).toMatchObject({ now: 50, speed: 0.5 });
  });
});

describe('movement', () => {
  it('is saved with the attempt and repeated in the replay', () => {
    const store = createMemoryAttemptStore();
    const controller = createFightController(firstFight, store);
    controller.start();
    controller.move('left');
    for (let passed = 0; passed < 90_000; passed += 100) {
      controller.frame(100);
    }
    expect(store.load()?.actions).toEqual([
      { time: 0, action: { type: 'move', direction: 'left' } },
    ]);

    controller.restart();
    expect(controller.getSnapshot().units['healer']!.position).toEqual({ x: 2, y: 2 });
  });
});
