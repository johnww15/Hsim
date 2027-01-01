import { describe, expect, it } from 'vitest';
import { strike, testEncounter } from './testing/testEncounter';
import { Simulation } from '@/rules/clock';
import type { Encounter } from './schema';
import { createEncounterRules } from './encounterRules';
import { eventsOf, fight, unit, type Fight } from './testing/testFight';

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

  it('never picks the same one twice in a row, when told not to', () => {
    const mechanics = [{ ...surprise[0]!, pick: 'randomNoRepeat' as const }];
    const encounter = { ...testEncounter, mechanics };
    for (let seed = 1; seed <= 20; seed++) {
      const simulation = new Simulation(createEncounterRules(encounter), seed);
      simulation.start();
      simulation.advance(100_000);
      const targets = simulation.state.events.flatMap((e) =>
        e.type === 'damage' ? [e.targetId] : [],
      );
      expect(targets.length).toBeGreaterThan(5);
      expect(targets.filter((id, i) => id === targets[i - 1])).toEqual([]);
    }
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
