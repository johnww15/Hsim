import { describe, expect, it } from 'vitest';
import type { Encounter } from './schema';
import { type FightAction } from './encounterRules';
import { strike, testEncounter } from './testing/testEncounter';
import { eventsOf, fight, heal, quick, script, unit, type Fight } from './testing/testFight';

describe('casting', () => {
  it('lands after the cast time and only then costs mana', () => {
    const simulation = fight();
    simulation.advance(1000);
    simulation.dispatch(heal);
    simulation.advance(1999);
    expect(unit(simulation, 'healer').resources.mana!.amount).toBe(300);
    expect(unit(simulation, 'healer').casting?.endsAt).toBe(3000);

    simulation.advance(1);
    expect(unit(simulation, 'healer').resources.mana!.amount).toBe(200);
    expect(unit(simulation, 'healer').casting).toBeNull();
    expect(eventsOf(simulation, 'healing')).toEqual([
      expect.objectContaining({ time: 3000, effective: 300, overheal: 0 }),
    ]);
  });

  it('reports overheal', () => {
    const simulation = fight();
    simulation.advance(1000);
    simulation.dispatch({ ...heal, targetId: 'healer' });
    simulation.advance(2000);

    expect(eventsOf(simulation, 'healing')).toEqual([
      expect.objectContaining({ effective: 0, overheal: 300 }),
    ]);
  });

  it.each([
    ['unknownAbility', { ...heal, abilityId: 'nothing' }],
    ['invalidTarget', { ...heal, targetId: 'boss' }],
    ['invalidTarget', { ...heal, targetId: 'nobody' }],
  ] as const)('is refused with %s', (reason, action) => {
    const simulation = fight();
    simulation.dispatch(action);

    expect(eventsOf(simulation, 'castRejected')).toEqual([expect.objectContaining({ reason })]);
  });

  it('is refused while casting, during the global cooldown and without mana', () => {
    const simulation = fight({ mechanics: [] });
    const castAt = (time: number, action: FightAction) => {
      simulation.advance(time - simulation.now);
      simulation.dispatch(action);
    };

    castAt(0, heal); // mana 300, lands at 2000 and leaves 200
    castAt(100, quick); // refused: still casting
    castAt(2000, quick); // leaves 150
    castAt(2100, quick); // refused: global cooldown
    castAt(3500, heal); // lands at 5500 and leaves 50
    castAt(5500, heal); // refused: needs 100 mana

    const reasons = simulation.state.events.flatMap((event) =>
      event.type === 'castRejected' ? [[event.time, event.reason]] : [],
    );
    expect(reasons).toEqual([
      [100, 'alreadyCasting'],
      [2100, 'onGlobalCooldown'],
      [5500, 'notEnough:mana'],
    ]);
  });
});

describe('spell queue', () => {
  it('casts a press from the last 0.3 s as soon as the cast ends', () => {
    const { simulation, castAt, started, refused } = script();
    castAt(0, heal);
    castAt(1700, quick);
    simulation.advance(1000);

    expect(started()).toEqual([
      [0, 'heal'],
      [2000, 'quick'],
    ]);
    expect(refused()).toEqual([]);
  });

  it('refuses a press made any earlier', () => {
    const { castAt, refused } = script();
    castAt(0, heal);
    castAt(1699, quick);

    expect(refused()).toEqual([[1699, 'alreadyCasting']]);
  });

  it('queues against the global cooldown after an instant', () => {
    const { simulation, castAt, started } = script();
    castAt(0, quick);
    castAt(1200, quick);
    simulation.advance(500);

    expect(started()).toEqual([
      [0, 'quick'],
      [1500, 'quick'],
    ]);
  });

  it('keeps only the latest press', () => {
    const { simulation, castAt, started } = script();
    castAt(0, heal);
    castAt(1800, heal);
    castAt(1900, quick);
    simulation.advance(5000);

    expect(started()).toEqual([
      [0, 'heal'],
      [2000, 'quick'],
    ]);
  });

  it('drops the queued press when the caster dies', () => {
    const lethal = strike('boss', 'healer', 1900, 500);
    const { simulation, castAt, started } = script({ mechanics: [lethal] });
    castAt(0, heal);
    castAt(1800, quick);
    simulation.advance(5000);

    expect(started()).toEqual([[0, 'heal']]);
    expect(simulation.state.units.healer!.queued).toBeNull();
  });
});

describe('ability cooldown', () => {
  const abilities = testEncounter.abilities.map((ability) =>
    ability.id === 'quick' ? { ...ability, cooldownMs: 6000 } : ability,
  );

  it('blocks only that ability until it is ready', () => {
    const { castAt, started, refused } = script({ abilities });
    castAt(0, quick);
    castAt(2000, quick);
    castAt(2000, heal);
    castAt(6000, quick);

    expect(refused()).toEqual([[2000, 'onCooldown']]);
    expect(started()).toEqual([
      [0, 'quick'],
      [2000, 'heal'],
      [6000, 'quick'],
    ]);
  });
});

describe('group abilities', () => {
  const group: Encounter['abilities'][number] = {
    id: 'group',
    name: 'Group Heal',
    target: 'group',
    cost: { mana: 100 },
    castMs: 1000,
    cooldownMs: 0,
    effects: [{ type: 'heal', amount: 100 }],
  };
  const cast: FightAction = { type: 'cast', abilityId: 'group', targetId: '' };

  it('heals each living group member and reports overheal', () => {
    const { simulation, castAt } = script({ abilities: [group] });
    simulation.state.units['tank']!.health = 850;
    simulation.state.units['healer']!.health = 460;
    castAt(0, cast);
    simulation.advance(1000);

    const healed = simulation.state.events.flatMap((event) =>
      event.type === 'healing' ? [[event.targetId, event.effective, event.overheal]] : [],
    );
    expect(healed).toEqual([
      ['tank', 100, 0],
      ['healer', 40, 60],
    ]);
    expect(simulation.state.units['boss']!.health).toBe(2000);
  });

  it('leaves the dead alone', () => {
    const { simulation, castAt } = script({ abilities: [group] });
    simulation.state.units['tank']!.health = 0;
    castAt(0, cast);
    simulation.advance(1000);

    expect(simulation.state.units['tank']!.health).toBe(0);
  });
});

describe('target death', () => {
  // The boss kills the tank with one hit after a second.
  const lethal = [strike('boss', 'tank', 1000, 1000)];
  const cancelled = (simulation: ReturnType<typeof script>['simulation']) =>
    simulation.state.events.filter((event) => event.type === 'castCancelled').map((e) => e.time);

  it('stops the cast at once, without spending mana', () => {
    // Nobody has to survive, so the fight carries on after the death.
    const { simulation, castAt } = script({ mechanics: lethal, mustSurvive: ['healer'] });
    castAt(0, heal);
    simulation.advance(1000);

    const healer = simulation.state.units['healer']!;
    expect(healer.casting).toBeNull();
    expect(healer.resources.mana!.amount).toBe(300);
    expect(cancelled(simulation)).toEqual([1000]);
  });

  it('drops a queued press aimed at the dead', () => {
    const { simulation, castAt, started } = script({
      mechanics: [strike('boss', 'tank', 1900, 1000)],
      mustSurvive: ['healer'],
    });
    castAt(0, heal);
    castAt(1800, quick);
    simulation.advance(1000);

    expect(simulation.state.units['healer']!.queued).toBeNull();
    expect(started()).toEqual([[0, 'heal']]);
  });

  it('leaves a cast on someone else running', () => {
    const { simulation, castAt } = script({ mechanics: lethal, mustSurvive: ['healer'] });
    castAt(0, { ...heal, targetId: 'healer' });
    simulation.advance(1000);

    expect(simulation.state.units['healer']!.casting).not.toBeNull();
  });
});

describe('a cast that decides the fight', () => {
  const smite = {
    id: 'smite',
    name: 'Smite',
    target: 'enemy' as const,
    cost: { mana: 0 },
    castMs: 1000,
    cooldownMs: 0,
    effects: [{ type: 'damage' as const, amount: 2000 }],
  };

  it('ends it as the cast lands', () => {
    const { simulation, castAt } = script({ abilities: [smite] });
    castAt(0, { type: 'cast', abilityId: 'smite', targetId: 'boss' });
    simulation.advance(5000);

    expect(simulation.status).toBe('completed');
    expect(simulation.now).toBe(1000);
  });
});

describe('channels', () => {
  const channel = {
    ...testEncounter.abilities[0]!,
    id: 'channel',
    castMs: 3000,
    cooldownMs: 10_000,
    channel: { tickMs: 1000 },
    effects: [{ type: 'heal' as const, amount: 50 }],
  };
  const cast: FightAction = { type: 'cast', abilityId: 'channel', targetId: 'tank' };
  const step: FightAction = { type: 'move', direction: 'up' };
  const healTimes = (simulation: Fight) => eventsOf(simulation, 'healing').map((e) => e.time);
  const start = (changes: { stopsOnMove?: boolean } = {}) => {
    const abilities = [...testEncounter.abilities, { ...channel, ...changes }];
    const simulation = fight({ abilities });
    simulation.dispatch(cast);
    return simulation;
  };

  it('is paid for as it starts and heals at every step until it ends', () => {
    const simulation = start();
    expect(unit(simulation, 'healer').resources.mana!.amount).toBe(200);
    expect(unit(simulation, 'healer').cooldowns.channel).toBe(10_000);
    simulation.advance(4000);

    expect(healTimes(simulation)).toEqual([1000, 2000, 3000]);
    expect(unit(simulation, 'healer').casting).toBeNull();
    expect(eventsOf(simulation, 'castFinished')).toHaveLength(1);
  });

  it('stops on a step if it says so, keeping what it did', () => {
    const simulation = start({ stopsOnMove: true });
    simulation.advance(1500);
    simulation.dispatch(step);
    simulation.advance(3000);

    expect(healTimes(simulation)).toEqual([1000]);
    expect(unit(simulation, 'healer').resources.mana!.amount).toBe(200);
    expect(eventsOf(simulation, 'castCancelled')).toHaveLength(1);
  });

  it('carries on through a step if it can be cast on the move', () => {
    const simulation = start({ stopsOnMove: false });
    simulation.dispatch(step);
    simulation.advance(4000);

    expect(healTimes(simulation)).toEqual([1000, 2000, 3000]);
  });

  it('stops any timed cast on a step, unless it says otherwise, at no cost', () => {
    const slow = { ...channel, id: 'slow', channel: undefined };
    const simulation = fight({ abilities: [...testEncounter.abilities, slow] });
    simulation.dispatch({ type: 'cast', abilityId: 'slow', targetId: 'tank' });
    simulation.advance(1000);
    simulation.dispatch(step);
    simulation.advance(3000);

    expect(healTimes(simulation)).toEqual([]);
    expect(unit(simulation, 'healer').resources.mana!.amount).toBe(300);
    expect(unit(simulation, 'healer').cooldowns.slow).toBeUndefined();
    expect(eventsOf(simulation, 'castCancelled')).toHaveLength(1);
  });

  it('lets the next cast be queued as it finishes', () => {
    const simulation = start();
    simulation.advance(2800);
    simulation.dispatch(quick);
    simulation.advance(200);

    expect(eventsOf(simulation, 'castStarted')).toHaveLength(2);
  });
});
