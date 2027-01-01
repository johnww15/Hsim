import { describe, expect, it } from 'vitest';
import type { Encounter } from './schema';
import { type FightAction } from './encounterRules';
import { strike } from './testing/testEncounter';
import { script } from './testing/testFight';

describe('shield', () => {
  const shield: Encounter['abilities'][number] = {
    id: 'shield',
    name: 'Shield',
    target: 'ally',
    cost: { mana: 50 },
    castMs: 0,
    cooldownMs: 0,
    effects: [{ type: 'shield', amount: 150, durationMs: 5000 }],
  };
  const cast: FightAction = { type: 'cast', abilityId: 'shield', targetId: 'tank' };
  const hit = (everyMs: number, amount: number) => [strike('boss', 'tank', everyMs, amount)];
  const run = (mechanics: Encounter['mechanics'] = []) => {
    const setup = script({ abilities: [shield], mechanics });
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
    cost: { mana: 50 },
    castMs: 0,
    cooldownMs: 0,
    effects: [{ type: 'healOverTime', amount: 40, everyMs: 2000, durationMs: 6000, onCast: false }],
  };
  const cast: FightAction = { type: 'cast', abilityId: 'soothe', targetId: 'tank' };
  const run = (health: number, mechanics: Encounter['mechanics'] = []) => {
    const setup = script({ abilities: [soothe], mechanics, mustSurvive: ['healer'] });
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
    expect(simulation.state.units['healer']!.resources.mana!.amount).toBe(250);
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
    const { simulation, castAt, tank, ticks } = run(100, [strike('boss', 'tank', 1000, 500)]);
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
    cost: { mana: 0 },
    castMs: 0,
    cooldownMs: 0,
    effects: [
      { type: 'shield' as const, amount: 100, durationMs: 8000 },
      { type: 'healOverTime' as const, amount: 10, everyMs: 1000, durationMs: 4000, onCast: false },
    ],
  };
  const action: FightAction = { type: 'cast', abilityId: 'ward', targetId: 'tank' };

  it('keeps both, and refreshes each without adding up', () => {
    const { simulation, castAt } = script({ abilities: [ward] });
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

describe('dispel', () => {
  const cleanse = {
    id: 'cleanse',
    name: 'Cleanse',
    target: 'ally' as const,
    cost: { mana: 30 },
    castMs: 0,
    cooldownMs: 8000,
    effects: [{ type: 'dispel' as const }],
  };
  const poison = (id: string, dispellable: boolean) => ({
    ...strike('boss', 'tank', 1000, 1),
    id,
    effects: [
      { type: 'damageOverTime' as const, amount: 10, everyMs: 1000, durationMs: 5000, dispellable },
    ],
  });

  it('removes only the harmful effects that can be dispelled', () => {
    const { simulation, castAt } = script({
      abilities: [cleanse],
      mechanics: [poison('venom', true), poison('curse', false)],
    });
    castAt(1000, { type: 'cast', abilityId: 'cleanse', targetId: 'tank' });

    const tank = simulation.state.units['tank']!;
    expect(tank.effects.map((effect) => effect.id)).toEqual(['curse']);
  });

  it('is refused at no cost when there is nothing to remove', () => {
    const { simulation, castAt, refused } = script({
      abilities: [cleanse],
      mechanics: [poison('curse', false)],
    });
    castAt(1000, { type: 'cast', abilityId: 'cleanse', targetId: 'tank' });

    const healer = simulation.state.units['healer']!;
    expect(refused()).toEqual([[1000, 'nothingToDispel']]);
    expect([healer.resources.mana!.amount, healer.gcdEndsAt, healer.cooldowns]).toEqual([
      300,
      0,
      {},
    ]);
  });
});
