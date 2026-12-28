import { describe, expect, it } from 'vitest';
import { Simulation } from '../../simulation';
import type { Encounter } from '../definitions/schema';
import { createEncounterRules, type FightAction } from './encounterRules';
import { testEncounter } from './testEncounter';

function fight(changes: Partial<Encounter> = {}) {
  const simulation = new Simulation(createEncounterRules({ ...testEncounter, ...changes }), 1);
  simulation.start();
  return simulation;
}

const heal: FightAction = { type: 'cast', abilityId: 'heal', targetId: 'tank' };
const quick: FightAction = { type: 'cast', abilityId: 'quick', targetId: 'tank' };

type Fight = ReturnType<typeof fight>;
const unit = (simulation: Fight, id: string) => simulation.state.units[id]!;
const eventsOf = (simulation: Fight, type: string) =>
  simulation.state.events.filter((event) => event.type === type);

describe('casting', () => {
  it('lands after the cast time and only then costs mana', () => {
    const simulation = fight();
    simulation.advance(1000);
    simulation.dispatch(heal);
    simulation.advance(1999);
    expect(unit(simulation, 'healer').mana).toBe(300);
    expect(unit(simulation, 'healer').casting?.endsAt).toBe(3000);

    simulation.advance(1);
    expect(unit(simulation, 'healer').mana).toBe(200);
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
    const simulation = fight({ attacks: [] });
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
      [5500, 'notEnoughMana'],
    ]);
  });
});

describe('mana regeneration', () => {
  it('restores mana every second up to the maximum', () => {
    const units = testEncounter.units.map((unit) =>
      unit.id === 'healer' ? { ...unit, manaPerSecond: 30 } : unit,
    );
    const simulation = fight({ units, attacks: [] });
    simulation.dispatch(quick);
    simulation.advance(1000);
    expect(unit(simulation, 'healer').mana).toBe(280);

    simulation.advance(5000);
    expect(unit(simulation, 'healer').mana).toBe(300);
  });
});

describe('death', () => {
  const lethal = { sourceId: 'boss', targetId: 'healer', everyMs: 500, amount: 500 };

  it("cancels the dead unit's cast and loses the fight", () => {
    const simulation = fight({ attacks: [lethal] });
    simulation.dispatch(heal);
    simulation.advance(5000);

    expect(simulation.status).toBe('failed');
    expect(unit(simulation, 'healer').casting).toBeNull();
    expect(unit(simulation, 'healer').mana).toBe(300);
    expect(eventsOf(simulation, 'castCancelled')).toHaveLength(1);
    expect(eventsOf(simulation, 'healing')).toHaveLength(0);
  });

  it('cancels a cast whose target dies before it lands', () => {
    const simulation = fight({
      mustSurvive: ['healer'],
      attacks: [{ ...lethal, targetId: 'tank', amount: 1000 }],
    });
    simulation.dispatch(heal);
    simulation.advance(2000);

    expect(eventsOf(simulation, 'castCancelled')).toHaveLength(1);
    expect(unit(simulation, 'tank').health).toBe(0);
    expect(unit(simulation, 'healer').mana).toBe(300);
  });

  it('goes on when someone dies who does not have to survive', () => {
    const units = [
      ...testEncounter.units,
      { id: 'mage', name: 'Mage', team: 'party' as const, maxHealth: 100, maxMana: 0, manaPerSecond: 0 },
    ];
    const attacks = [{ sourceId: 'boss', targetId: 'mage', everyMs: 500, amount: 100 }];
    const simulation = fight({ units, attacks });
    simulation.advance(1000);

    expect(simulation.status).toBe('running');
    expect(unit(simulation, 'mage').health).toBe(0);
  });

  it('wins when every enemy is dead', () => {
    const simulation = fight({
      attacks: [{ sourceId: 'tank', targetId: 'boss', everyMs: 1000, amount: 2000 }],
    });
    simulation.advance(1000);

    expect(simulation.status).toBe('completed');
  });
});

it('gives the same fight for the same actions', () => {
  const run = () => {
    const simulation = fight();
    simulation.advance(1200);
    simulation.dispatch(heal);
    simulation.advance(2500);
    simulation.dispatch(quick);
    simulation.advance(60_000);
    return simulation.state;
  };

  expect(run()).toEqual(run());
});

describe('enrage', () => {
  it('multiplies enemy damage from the moment it starts, and only enemy damage', () => {
    const encounter = { ...testEncounter, enrage: { afterMs: 2000, damageMultiplier: 3 } };
    const simulation = new Simulation(createEncounterRules(encounter), 1);
    simulation.start();
    simulation.advance(2000);

    // The boss hits for 200 then 600; the tank keeps hitting for 100.
    expect(simulation.state.units['tank']!.health).toBe(200);
    expect(simulation.state.units['boss']!.health).toBe(1800);
    expect(simulation.state.enraged).toBe(true);
  });
});

describe('scripted attacks', () => {
  type Scripted = NonNullable<Encounter['script']>[number];
  const entry: Scripted = {
    id: 'ambush',
    name: 'Ambush',
    sourceId: 'boss',
    firstMs: 1000,
    everyMs: 2000,
    targetIds: ['tank', 'healer'],
    pick: 'inTurn',
    hit: 100,
  };
  const run = (changes: Partial<Scripted>) => {
    const simulation = fight({ attacks: [], script: [{ ...entry, ...changes }] });
    const hits = () =>
      simulation.state.events.flatMap((e) => (e.type === 'damage' ? [[e.time, e.targetId]] : []));
    return { simulation, hits };
  };

  it('starts when told and takes the targets in turn', () => {
    const { simulation, hits } = run({});
    simulation.advance(5000);

    expect(hits()).toEqual([
      [1000, 'tank'],
      [3000, 'healer'],
      [5000, 'tank'],
    ]);
  });

  it('can hit every target at once', () => {
    const { simulation, hits } = run({ pick: 'all' });
    simulation.advance(1000);

    expect(hits()).toEqual([
      [1000, 'tank'],
      [1000, 'healer'],
    ]);
  });

  it('ends the fight when a debuff tick kills, and leaves nothing behind', () => {
    const { simulation, hits } = run({
      hit: undefined,
      targetIds: ['tank'],
      everyMs: 60_000,
      debuff: { amount: 600, everyMs: 1000, durationMs: 4000 },
    });
    simulation.advance(10_000);

    expect(hits()).toEqual([
      [2000, 'tank'],
      [3000, 'tank'],
    ]);
    expect(simulation.status).toBe('failed');
    expect(simulation.state.units['tank']!.effects).toEqual([]);
  });
});

describe('surprise attacks', () => {
  const script: Encounter['script'] = [
    {
      id: 'venom',
      name: 'Venom',
      sourceId: 'boss',
      firstMs: 5000,
      everyMs: 10_000,
      jitterMs: 2000,
      hidden: true,
      targetIds: ['tank', 'healer'],
      pick: 'random',
      hit: 1,
    },
  ];
  const hits = (seed: number) => {
    const encounter = { ...testEncounter, attacks: [], script };
    const simulation = new Simulation(createEncounterRules(encounter), seed);
    simulation.start();
    simulation.advance(100_000);
    return simulation.state.events.flatMap((e) =>
      e.type === 'damage' ? [{ time: e.time, targetId: e.targetId }] : [],
    );
  };

  it('repeats exactly for the same seed and differs for another', () => {
    expect(hits(1)).toEqual(hits(1));
    expect(hits(2)).not.toEqual(hits(1));
  });

  it('stays close to its usual times without drifting', () => {
    hits(1).forEach(({ time }, turn) => {
      expect(Math.abs(time - (5000 + turn * 10_000))).toBeLessThanOrEqual(2000);
    });
    expect(new Set(hits(1).map((hit) => hit.targetId))).toEqual(new Set(['tank', 'healer']));
  });
});

