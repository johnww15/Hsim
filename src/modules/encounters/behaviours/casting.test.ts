import { describe, expect, it } from 'vitest';
import { Simulation } from '../../simulation';
import type { Encounter } from '../definitions/schema';
import { createEncounterRules, type FightAction } from './encounterRules';
import { testEncounter } from './testEncounter';

const heal: FightAction = { type: 'cast', abilityId: 'heal', targetId: 'tank' };
const quick: FightAction = { type: 'cast', abilityId: 'quick', targetId: 'tank' };

function fight(changes: Partial<Encounter> = {}) {
  const encounter = { ...testEncounter, attacks: [], ...changes };
  const simulation = new Simulation(createEncounterRules(encounter), 1);
  simulation.start();
  const castAt = (time: number, action: FightAction) => {
    simulation.advance(time - simulation.now);
    simulation.dispatch(action);
  };
  const started = () =>
    simulation.state.events.flatMap((event) =>
      event.type === 'castStarted' ? [[event.time, event.abilityId]] : [],
    );
  const refused = () =>
    simulation.state.events.flatMap((event) =>
      event.type === 'castRejected' ? [[event.time, event.reason]] : [],
    );
  return { simulation, castAt, started, refused };
}

describe('spell queue', () => {
  it('casts a press from the last 0.3 s as soon as the cast ends', () => {
    const { simulation, castAt, started, refused } = fight();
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
    const { castAt, refused } = fight();
    castAt(0, heal);
    castAt(1699, quick);

    expect(refused()).toEqual([[1699, 'alreadyCasting']]);
  });

  it('queues against the global cooldown after an instant', () => {
    const { simulation, castAt, started } = fight();
    castAt(0, quick);
    castAt(1200, quick);
    simulation.advance(500);

    expect(started()).toEqual([
      [0, 'quick'],
      [1500, 'quick'],
    ]);
  });

  it('keeps only the latest press', () => {
    const { simulation, castAt, started } = fight();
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
    const lethal = { sourceId: 'boss', targetId: 'healer', everyMs: 1900, amount: 500 };
    const { simulation, castAt, started } = fight({ attacks: [lethal] });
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
    const { castAt, started, refused } = fight({ abilities });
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

describe('party abilities', () => {
  const group: Encounter['abilities'][number] = {
    id: 'group',
    name: 'Group Heal',
    target: 'party',
    manaCost: 100,
    castMs: 1000,
    cooldownMs: 0,
    effects: [{ type: 'heal', amount: 100 }],
  };
  const cast: FightAction = { type: 'cast', abilityId: 'group', targetId: '' };

  it('heals each living party member and reports overheal', () => {
    const { simulation, castAt } = fight({ abilities: [group] });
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
    const { simulation, castAt } = fight({ abilities: [group] });
    simulation.state.units['tank']!.health = 0;
    castAt(0, cast);
    simulation.advance(1000);

    expect(simulation.state.units['tank']!.health).toBe(0);
  });
});

describe('target death', () => {
  // The boss kills the tank with one hit after a second.
  const lethal = [{ sourceId: 'boss', targetId: 'tank', everyMs: 1000, amount: 1000 }];
  const cancelled = (simulation: ReturnType<typeof fight>['simulation']) =>
    simulation.state.events.filter((event) => event.type === 'castCancelled').map((e) => e.time);

  it('stops the cast at once, without spending mana', () => {
    // Nobody has to survive, so the fight carries on after the death.
    const { simulation, castAt } = fight({ attacks: lethal, mustSurvive: ['healer'] });
    castAt(0, heal);
    simulation.advance(1000);

    const healer = simulation.state.units['healer']!;
    expect(healer.casting).toBeNull();
    expect(healer.mana).toBe(300);
    expect(cancelled(simulation)).toEqual([1000]);
  });

  it('drops a queued press aimed at the dead', () => {
    const { simulation, castAt, started } = fight({
      attacks: [{ ...lethal[0]!, everyMs: 1900 }],
      mustSurvive: ['healer'],
    });
    castAt(0, heal);
    castAt(1800, quick);
    simulation.advance(1000);

    expect(simulation.state.units['healer']!.queued).toBeNull();
    expect(started()).toEqual([[0, 'heal']]);
  });

  it('leaves a cast on someone else running', () => {
    const { simulation, castAt } = fight({ attacks: lethal, mustSurvive: ['healer'] });
    castAt(0, { ...heal, targetId: 'healer' });
    simulation.advance(1000);

    expect(simulation.state.units['healer']!.casting).not.toBeNull();
  });
});

describe('shield', () => {
  const shield: Encounter['abilities'][number] = {
    id: 'shield',
    name: 'Shield',
    target: 'ally',
    manaCost: 50,
    castMs: 0,
    cooldownMs: 0,
    effects: [{ type: 'shield', amount: 150, durationMs: 5000 }],
  };
  const cast: FightAction = { type: 'cast', abilityId: 'shield', targetId: 'tank' };
  const hit = (everyMs: number, amount: number) => [
    { sourceId: 'boss', targetId: 'tank', everyMs, amount },
  ];
  const run = (attacks: Encounter['attacks'] = []) => {
    const setup = fight({ abilities: [shield], attacks });
    const tank = () => setup.simulation.state.units['tank']!;
    const amounts = (type: 'absorbed' | 'damage') =>
      setup.simulation.state.events.flatMap((e) => (e.type === type ? [e.amount] : []));
    const removed = () =>
      setup.simulation.state.events.flatMap((e) =>
        e.type === 'effectRemoved' ? [[e.time, e.reason, e.remaining]] : [],
      );
    return { ...setup, tank, amounts, removed };
  };

  it('absorbs damage before health is lost', () => {
    const { simulation, castAt, tank, amounts, removed } = run(hit(1000, 100));
    castAt(0, cast);
    simulation.advance(2000);

    expect(amounts('absorbed')).toEqual([100, 50]);
    expect(amounts('damage')).toEqual([50]);
    expect(tank().health).toBe(950);
    expect(removed()).toEqual([[2000, 'consumed', 0]]);
  });

  it('expires after its duration', () => {
    const { simulation, castAt, tank, removed } = run();
    castAt(0, cast);
    simulation.advance(5000);

    expect(tank().effects).toEqual([]);
    expect(removed()).toEqual([[5000, 'expired', 150]]);
  });

  it('is replaced, not stacked, when applied again', () => {
    const { simulation, castAt, tank, removed } = run(hit(1000, 100));
    castAt(0, cast);
    castAt(1500, cast);

    expect(tank().effects).toMatchObject([{ remaining: 150, expiresAt: 6500 }]);
    expect(removed()).toEqual([[1500, 'refreshed', 50]]);

    // The first shield's expiry must not remove the second.
    simulation.state.units['tank']!.effects[0]!.remaining = 10_000;
    simulation.advance(3600);
    expect(tank().effects).toHaveLength(1);
  });
});

describe('heal over time', () => {
  const soothe: Encounter['abilities'][number] = {
    id: 'soothe',
    name: 'Soothe',
    target: 'ally',
    manaCost: 50,
    castMs: 0,
    cooldownMs: 0,
    effects: [{ type: 'healOverTime', amount: 40, everyMs: 2000, durationMs: 6000 }],
  };
  const cast: FightAction = { type: 'cast', abilityId: 'soothe', targetId: 'tank' };
  const run = (health: number, attacks: Encounter['attacks'] = []) => {
    const setup = fight({ abilities: [soothe], attacks, mustSurvive: ['healer'] });
    const tank = () => setup.simulation.state.units['tank']!;
    tank().health = health;
    const ticks = () =>
      setup.simulation.state.events.flatMap((e) =>
        e.type === 'healing' ? [[e.time, e.effective, e.overheal]] : [],
      );
    return { ...setup, tank, ticks };
  };

  it('heals at each interval, the last as it ends, and reports overheal', () => {
    const { simulation, castAt, tank, ticks } = run(930);
    castAt(0, cast);
    simulation.advance(10_000);

    expect(ticks()).toEqual([
      [2000, 40, 0],
      [4000, 30, 10],
      [6000, 0, 40],
    ]);
    expect(tank().effects).toEqual([]);
    expect(simulation.state.units['healer']!.mana).toBe(250);
  });

  it('starts over, without adding up, when applied again', () => {
    const { simulation, castAt, tank, ticks } = run(100);
    castAt(0, cast);
    castAt(3000, cast);

    expect(tank().effects).toMatchObject([{ remaining: 120, expiresAt: 9000 }]);
    simulation.advance(10_000);
    expect(ticks().map(([time]) => time)).toEqual([2000, 5000, 7000, 9000]);
  });

  it('ends when its holder dies', () => {
    const { simulation, castAt, tank, ticks } = run(100, [
      { sourceId: 'boss', targetId: 'tank', everyMs: 1000, amount: 500 },
    ]);
    castAt(0, cast);
    simulation.advance(10_000);

    expect(tank().effects).toEqual([]);
    expect(ticks()).toEqual([]);
  });
});


describe('an ability with two lasting effects', () => {
  const ward = {
    id: 'ward',
    name: 'Ward',
    target: 'ally' as const,
    manaCost: 0,
    castMs: 0,
    cooldownMs: 0,
    effects: [
      { type: 'shield' as const, amount: 100, durationMs: 8000 },
      { type: 'healOverTime' as const, amount: 10, everyMs: 1000, durationMs: 4000 },
    ],
  };
  const action: FightAction = { type: 'cast', abilityId: 'ward', targetId: 'tank' };

  it('keeps both, and refreshes each without adding up', () => {
    const { simulation, castAt } = fight({ abilities: [ward] });
    const lasting = () =>
      simulation.state.units['tank']!.effects.map((effect) => [effect.kind, effect.remaining]);

    castAt(0, action);
    expect(lasting()).toEqual([
      ['shield', 100],
      ['healOverTime', 40],
    ]);

    castAt(1500, action);
    expect(lasting()).toEqual([
      ['shield', 100],
      ['healOverTime', 40],
    ]);
  });
});

describe('a cast that decides the fight', () => {
  const smite = {
    id: 'smite',
    name: 'Smite',
    target: 'enemy' as const,
    manaCost: 0,
    castMs: 1000,
    cooldownMs: 0,
    effects: [{ type: 'damage' as const, amount: 2000 }],
  };

  it('ends it as the cast lands', () => {
    const { simulation, castAt } = fight({ abilities: [smite] });
    castAt(0, { type: 'cast', abilityId: 'smite', targetId: 'boss' });
    simulation.advance(5000);

    expect(simulation.status).toBe('completed');
    expect(simulation.now).toBe(1000);
  });
});
