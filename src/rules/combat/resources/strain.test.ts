import { describe, expect, it } from 'vitest';
import { combatLog, fightSeries, summarise } from '@/rules/reports';
import { firstFight } from '@/content';
import { testSpell, spellFight } from '@/rules/fight/testing/testSpellFight';
import { encounterSchema } from '@/rules/fight/schema';
import type { Unit } from '@/rules/units';

// Made-up abilities, to show the mechanics belong to no class in particular.
const abilities = [
  testSpell('testStrainStrike', 'enemy', [
    { type: 'damage', amount: 500 },
    { type: 'restoreResource', resource: 'strain', amount: 400 },
  ]),
  testSpell('testStrainHeal', 'ally', [{ type: 'heal', amount: 1000 }], { cost: { strain: 1000 } }),
  testSpell('testHealthCostHeal', 'ally', [{ type: 'heal', amount: 2000 }], {
    cost: { health: 1500 },
  }),
];

const encounter = {
  ...firstFight,
  units: firstFight.units.map((unit) =>
    unit.id === firstFight.healerId ? { ...unit, resources: { strain: { drain: 0.1 } } } : unit,
  ),
  abilities,
};

function fight() {
  const made = spellFight(abilities, { units: encounter.units });
  made.run(200);
  return { ...made, status: () => made.simulation.status };
}

/** A unit's strain and health. */
const strainAndHealth = (unit: Unit) => [unit.resources.strain!.amount, unit.health];

describe('strain', () => {
  it('is taken from health a share at a time, until it is gone', () => {
    const { run, cast, unit } = fight();
    cast('testStrainHeal');
    expect(strainAndHealth(unit('healer'))).toEqual([1000, 6000]);

    run(1000);
    expect(strainAndHealth(unit('healer'))).toEqual([900, 5900]);
    run(60_000);
    expect(strainAndHealth(unit('healer'))).toEqual([0, 5000]);
  });

  it('is eased by an ability that restores it', () => {
    const { run, cast, unit } = fight();
    cast('testStrainHeal');
    run(1500);
    const before = unit('healer').resources.strain!.amount;
    cast('testStrainStrike', 'boss');
    expect(unit('healer').resources.strain!.amount).toBe(before - 400);
  });

  it('loses the fight if it takes the last of the healer', () => {
    const { run, cast, unit, status } = fight();
    for (let i = 0; i < 8; i++) {
      cast('testStrainHeal');
      run(1500);
    }
    run(30_000);
    expect(unit('healer').health).toBe(0);
    expect(status()).toBe('failed');
  });

  it('cannot be asked of a healer who has none', () => {
    const without = { ...encounter, units: firstFight.units };
    expect(encounterSchema.safeParse(without).error?.message).toContain('has no strain');
  });
});

describe('a health cost', () => {
  it('is paid at once, but never with the last of it', () => {
    const { run, cast, unit, refusals } = fight();
    for (let i = 0; i < 4; i++) {
      cast('testHealthCostHeal');
      run(1500);
    }
    expect(unit('healer').health).toBe(1500);
    expect(refusals()).toEqual(['notEnough:health']);
  });

  it('counts as harm in the results, though not as healing', () => {
    const { cast, events } = fight();
    cast('testHealthCostHeal');
    const group = ['tank', 'healer'];
    const { units } = summarise(events(), 'healer', group);
    expect(units.find((entry) => entry.id === 'healer')!.damageTaken).toBe(1500);
    const { bins } = fightSeries(events(), 'healer', group, new Set());
    expect(bins.some((bin) => bin.damage > 0)).toBe(true);
  });
});

describe('restoring mana', () => {
  it('gives back no more than was spent', () => {
    const spend = testSpell('testManaHeal', 'ally', [{ type: 'heal', amount: 10 }], {
      cost: { mana: 100 },
    });
    const recover = testSpell('testRestoreMana', 'self', [
      { type: 'restoreResource', resource: 'mana', amount: 500 },
    ]);
    const { run, cast, unit } = spellFight([spend, recover]);
    const held = () => unit('healer').resources.mana!.amount;
    cast('testManaHeal');
    expect(held()).toBe(700);
    run(1500);
    cast('testRestoreMana', 'healer');
    expect(held()).toBe(800);
  });
});

describe('the combat log', () => {
  it('lists a health cost, but not each share strain takes', () => {
    const { run, cast, events } = fight();
    cast('testHealthCostHeal');
    run(1500);
    cast('testStrainHeal');
    run(3000);
    const lines = combatLog(events(), {
      unitName: (id) => id,
      actionName: (id) => id,
      channelledIds: new Set(),
      steadyIds: new Set(),
    }).map((entry) => entry.text);
    expect(lines.filter((line) => line.includes('health'))).toEqual([
      'testHealthCostHeal costs healer 1500 health',
    ]);
  });
});
