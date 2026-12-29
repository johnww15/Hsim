import { describe, expect, it } from 'vitest';
import type { Rules } from '../types/rules';
import { Simulation } from './simulation';
import { testRules, type TestAction, type TestState } from './testRules';

const started = (seed = 1) => {
  const simulation = new Simulation(testRules, seed);
  simulation.start();
  return simulation;
};

/** Plays a fight with two heals, moving time forward in steps of `step` ms. */
function play(simulation: Simulation<TestState, TestAction>, step: number) {
  for (const until of [1300, 2700, 30_000]) {
    while (simulation.now < until && simulation.status === 'running') {
      simulation.advance(Math.min(step, until - simulation.now));
    }
    if (until < 30_000) {
      simulation.dispatch({ type: 'heal' });
    }
  }
  return simulation;
}

describe('determinism', () => {
  it('gives identical results for the same seed and actions', () => {
    const first = play(started(), 16);
    const second = play(started(), 16);

    expect(second.state).toEqual(first.state);
    expect(second.recording).toEqual(first.recording);
  });

  it('does not depend on how time is sliced', () => {
    expect(play(started(), 7).state).toEqual(play(started(), 5000).state);
  });

  it('differs with another seed', () => {
    expect(play(started(2), 16).state).not.toEqual(play(started(1), 16).state);
  });

  it('reproduces a fight from its recording', () => {
    const original = play(started(), 16);
    const replay = started();
    for (const { time, action } of original.recording) {
      replay.advance(time - replay.now);
      replay.dispatch(action);
    }
    replay.advance(30_000);

    expect(replay.state).toEqual(original.state);
    expect(replay.now).toBe(original.now);
  });
});

describe('startReplay', () => {
  it('plays the recorded actions at their times, however time is sliced', () => {
    const original = play(started(), 16);
    const replay = new Simulation(testRules, 1);
    replay.startReplay(original.recording);
    while (replay.status === 'running') {
      replay.advance(37);
    }

    expect(replay.state).toEqual(original.state);
    expect(replay.recording).toEqual(original.recording);
  });

  it('ignores new actions until reset', () => {
    const replay = new Simulation(testRules, 1);
    replay.startReplay([]);
    expect(replay.dispatch({ type: 'heal' })).toBe(false);

    replay.reset();
    replay.start();
    expect(replay.dispatch({ type: 'heal' })).toBe(true);
  });
});

describe('lifecycle', () => {
  it('does nothing before the start or while paused', () => {
    const simulation = new Simulation(testRules, 1);
    expect(simulation.status).toBe('ready');
    simulation.advance(5000);
    expect(simulation.now).toBe(0);

    simulation.start();
    simulation.pause();
    simulation.tick(5000);

    expect(simulation.now).toBe(0);
    expect(simulation.dispatch({ type: 'heal' })).toBe(false);
    expect(simulation.recording).toEqual([]);

    simulation.resume();
    simulation.tick(5000);
    expect(simulation.now).toBe(5000);
  });

  it('records each action with its simulation time', () => {
    const simulation = started();
    simulation.advance(1234);
    simulation.dispatch({ type: 'heal' });

    expect(simulation.recording).toEqual([{ time: 1234, action: { type: 'heal' } }]);
  });

  it('stops time when the fight ends', () => {
    const simulation = started();
    simulation.advance(60_000);
    const endedAt = simulation.now;

    expect(simulation.status).toBe('failed');
    simulation.advance(1000);
    expect(simulation.now).toBe(endedAt);
    expect(endedAt).toBeLessThan(60_000);
  });

  it('can be stopped', () => {
    const simulation = started();
    simulation.stop();

    expect(simulation.status).toBe('failed');
  });

  it('returns to a clean start on reset', () => {
    const simulation = started();
    const { health, log } = play(simulation, 16).state;
    const first = { health, log: [...log] };

    simulation.reset();
    expect(simulation.status).toBe('ready');
    expect(simulation.now).toBe(0);
    expect(simulation.recording).toEqual([]);

    simulation.start();
    expect(play(simulation, 16).state).toEqual(first);
  });
});

describe('time', () => {
  it('scales real time by the speed without losing fractions', () => {
    const simulation = started();
    simulation.setSpeed(0.5);
    for (let i = 0; i < 10; i++) {
      simulation.tick(5);
    }

    expect(simulation.now).toBe(25);
  });

  it('rejects a speed of zero or less', () => {
    expect(() => started().setSpeed(0)).toThrow(RangeError);
  });

  it('fails loudly on events that loop at one instant', () => {
    const looping: Rules<null, never> = {
      createState: () => null,
      start(context) {
        const again = () => context.schedule(0, again);
        again();
      },
      applyAction: () => {},
    };

    expect(() => new Simulation(looping, 1).start()).toThrow(/looping/);
  });
});
