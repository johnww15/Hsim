import { describe, expect, it } from 'vitest';
import { Simulation } from '../../simulation';
import type { Encounter } from '../definitions/schema';
import { createEncounterRules, type FightAction } from './encounterRules';
import { strike, testEncounter } from './testEncounter';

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
      [5500, 'notEnoughMana'],
    ]);
  });
});

describe('mana regeneration', () => {
  it('restores mana every second up to the maximum', () => {
    const units = testEncounter.units.map((unit) =>
      unit.id === 'healer' ? { ...unit, manaPerSecond: 30 } : unit,
    );
    const simulation = fight({ units, mechanics: [] });
    simulation.dispatch(quick);
    simulation.advance(1000);
    expect(unit(simulation, 'healer').mana).toBe(280);

    simulation.advance(5000);
    expect(unit(simulation, 'healer').mana).toBe(300);
  });
});

describe('death', () => {
  const lethal = strike('boss', 'healer', 500, 500);

  it("cancels the dead unit's cast and loses the fight", () => {
    const simulation = fight({ mechanics: [lethal] });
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
      mechanics: [strike('boss', 'tank', 500, 1000)],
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
      {
        id: 'mage',
        name: 'Mage',
        team: 'party' as const,
        maxHealth: 100,
        maxMana: 0,
        manaPerSecond: 0,
      },
    ];
    const mechanics = [strike('boss', 'mage', 500, 100)];
    const simulation = fight({ units, mechanics });
    simulation.advance(1000);

    expect(simulation.status).toBe('running');
    expect(unit(simulation, 'mage').health).toBe(0);
  });

  it('wins when every enemy is dead', () => {
    const simulation = fight({
      mechanics: [strike('tank', 'boss', 1000, 2000)],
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
  type Scripted = Encounter['mechanics'][number];
  const entry: Scripted = {
    id: 'ambush',
    name: 'Ambush',
    sourceId: 'boss',
    firstMs: 1000,
    everyMs: 2000,
    targetIds: ['tank', 'healer'],
    pick: 'inTurn',
    effects: [{ type: 'damage', amount: 100 }],
  };
  const run = (changes: Partial<Scripted>) => {
    const simulation = fight({ mechanics: [{ ...entry, ...changes }] });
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
      targetIds: ['tank'],
      everyMs: 60_000,
      effects: [{ type: 'damageOverTime', amount: 600, everyMs: 1000, durationMs: 4000 }],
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
  const surprise: Encounter['mechanics'] = [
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
      effects: [{ type: 'damage', amount: 1 }],
    },
  ];
  const hits = (seed: number) => {
    const encounter = { ...testEncounter, mechanics: surprise };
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

describe('mechanics', () => {
  it('can do anything an ability can, such as a boss shielding and enraging itself', () => {
    const frenzy: Encounter['mechanics'][number] = {
      id: 'frenzy',
      name: 'Frenzy',
      sourceId: 'boss',
      targetIds: ['boss'],
      pick: 'all',
      firstMs: 500,
      everyMs: 60_000,
      effects: [
        { type: 'shield', amount: 150, durationMs: 10_000 },
        { type: 'modifier', stat: 'damageDealt', multiplier: 2, durationMs: 10_000 },
      ],
    };
    const simulation = fight({ mechanics: [...testEncounter.mechanics, frenzy] });
    simulation.advance(1000);

    // The boss hits for 400 instead of 200, and its shield takes the tank's 100.
    expect(unit(simulation, 'tank').health).toBe(600);
    expect(unit(simulation, 'boss').health).toBe(2000);
  });
});

describe('bursts', () => {
  const burst = {
    ...strike('boss', 'tank', 10_000, 50),
    firstMs: 2000,
    burst: { durationMs: 3000, hitEveryMs: 1000 },
  };
  const hitTimes = (simulation: Fight) => eventsOf(simulation, 'damage').map((event) => event.time);

  it('keeps hitting from its start until it ends, then comes round again', () => {
    const simulation = fight({ mechanics: [burst] });
    simulation.advance(13_000);

    expect(hitTimes(simulation)).toEqual([2000, 3000, 4000, 12_000, 13_000]);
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
    expect(unit(simulation, 'healer').mana).toBe(200);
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
    expect(unit(simulation, 'healer').mana).toBe(200);
    expect(eventsOf(simulation, 'castCancelled')).toHaveLength(1);
  });

  it('carries on through a step otherwise', () => {
    const simulation = start();
    simulation.dispatch(step);
    simulation.advance(4000);

    expect(healTimes(simulation)).toEqual([1000, 2000, 3000]);
  });

  it('lets the next cast be queued as it finishes', () => {
    const simulation = start();
    simulation.advance(2800);
    simulation.dispatch(quick);
    simulation.advance(200);

    expect(eventsOf(simulation, 'castStarted')).toHaveLength(2);
  });
});
