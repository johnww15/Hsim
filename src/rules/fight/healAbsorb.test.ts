import { describe, expect, it } from 'vitest';
import type { Encounter } from './schema';
import { type FightAction } from './encounterRules';
import { strike } from './testing/testEncounter';
import { script } from './testing/testFight';

describe('healing absorb', () => {
  const ability = (
    id: string,
    effects: Encounter['abilities'][number]['effects'],
  ): Encounter['abilities'][number] => ({
    id,
    name: id,
    target: 'ally',
    cost: { mana: 10 },
    castMs: 0,
    cooldownMs: 0,
    effects,
  });
  const cast = (abilityId: string): FightAction => ({
    type: 'cast',
    abilityId,
    targetId: 'tank',
  });
  /** Puts an absorb of 150 on the tank, once, at one second. */
  const wither = {
    ...strike('boss', 'tank', 1000, 1),
    id: 'wither',
    everyMs: 60_000,
    effects: [{ type: 'healAbsorb' as const, amount: 150 }],
  };
  const run = (mechanics: Encounter['mechanics'] = [wither]) => {
    const setup = script({
      abilities: [
        ability('heal', [{ type: 'heal', amount: 100 }]),
        ability('shield', [{ type: 'shield', amount: 500, durationMs: 60_000 }]),
        ability('cleanse', [{ type: 'dispel' }]),
      ],
      mechanics,
    });
    const tank = () => setup.simulation.state.units['tank']!;
    const absorb = () => tank().effects.find((effect) => effect.kind === 'healAbsorb')?.remaining;
    return { ...setup, tank, absorb };
  };

  it('takes healing before any reaches health, and stays until it is spent', () => {
    const { simulation, castAt, tank, absorb } = run([
      { ...strike('boss', 'tank', 900, 300), everyMs: 60_000 },
      { ...wither, firstMs: 1700 },
    ]);
    simulation.advance(1700);
    expect([tank().health, absorb()]).toEqual([700, 150]);

    castAt(1700, cast('heal'));
    expect(absorb()).toBe(50);
    castAt(3200, cast('heal'));

    expect(absorb()).toBeUndefined();
    // Only what the absorb did not take reached the tank.
    expect(tank().health).toBe(750);
  });

  it('can be healed off a unit at full health, without counting as spare', () => {
    const { castAt, tank, absorb, simulation } = run();
    castAt(1000, cast('heal'));

    expect([tank().health, absorb()]).toEqual([1000, 50]);
    expect(simulation.state.events.filter((event) => event.type === 'healing')).toEqual([]);
  });

  it('is left alone by shields and cleansing, and adds up', () => {
    const { castAt, absorb, simulation } = run([{ ...wither, everyMs: 1000 }]);
    castAt(1000, cast('shield'));
    castAt(2500, cast('cleanse'));

    expect(absorb()).toBe(300);
    simulation.advance(20_000);
    expect(absorb()).toBeGreaterThan(300);
  });
});
