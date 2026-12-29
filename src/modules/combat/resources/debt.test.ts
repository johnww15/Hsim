import { describe, expect, it } from 'vitest';
import { combatLog, fightSeries, summarise } from '../../analytics';
import { firstFight } from '../../encounters';
import { spell, spellFight } from '../../encounters/behaviours/testSpellFight';
import { encounterSchema } from '../../encounters/definitions/schema';
import type { Unit } from '../../entities';

// Made-up abilities, to show the mechanics belong to no class in particular.
const abilities = [
  spell('strike', 'enemy', [
    { type: 'damage', amount: 50 },
    { type: 'restoreResource', resource: 'debt', amount: 40 },
  ]),
  spell('borrow', 'ally', [{ type: 'heal', amount: 100 }], { cost: { debt: 100 } }),
  spell('give', 'ally', [{ type: 'heal', amount: 200 }], { cost: { health: 150 } }),
];

const encounter = {
  ...firstFight,
  units: firstFight.units.map((unit) =>
    unit.id === firstFight.healerId ? { ...unit, resources: { debt: { drain: 0.1 } } } : unit,
  ),
  abilities,
};

function fight() {
  const made = spellFight(abilities, { units: encounter.units });
  made.run(200);
  return { ...made, status: () => made.simulation.status };
}

/** A unit's debt and health. */
const owed = (unit: Unit) => [unit.resources.debt!.amount, unit.health];

describe('debt', () => {
  it('is taken from health a share at a time, until paid off', () => {
    const { run, cast, unit } = fight();
    cast('borrow');
    expect(owed(unit('healer'))).toEqual([100, 600]);

    run(1000);
    expect(owed(unit('healer'))).toEqual([90, 590]);
    run(60_000);
    expect(owed(unit('healer'))).toEqual([0, 500]);
  });

  it('is paid off by an ability that restores it', () => {
    const { run, cast, unit } = fight();
    cast('borrow');
    run(1500);
    const before = unit('healer').resources.debt!.amount;
    cast('strike', 'boss');
    expect(unit('healer').resources.debt!.amount).toBe(before - 40);
  });

  it('loses the fight if it takes the last of the healer', () => {
    const { run, cast, unit, status } = fight();
    for (let i = 0; i < 8; i++) {
      cast('borrow');
      run(1500);
    }
    run(30_000);
    expect(unit('healer').health).toBe(0);
    expect(status()).toBe('failed');
  });

  it('cannot be asked of a healer who has none', () => {
    const without = { ...encounter, units: firstFight.units };
    expect(encounterSchema.safeParse(without).error?.message).toContain('has no debt');
  });
});

describe('a health cost', () => {
  it('is paid at once, but never with the last of it', () => {
    const { run, cast, unit, refusals } = fight();
    for (let i = 0; i < 4; i++) {
      cast('give');
      run(1500);
    }
    expect(unit('healer').health).toBe(150);
    expect(refusals()).toEqual(['notEnough:health']);
  });

  it('counts as harm in the results, though not as healing', () => {
    const { cast, events } = fight();
    cast('give');
    const party = ['tank', 'healer'];
    const { units } = summarise(events(), 'healer', party);
    expect(units.find((entry) => entry.id === 'healer')!.damageTaken).toBe(150);
    const { bins } = fightSeries(events(), 'healer', party, new Set());
    expect(bins.some((bin) => bin.damage > 0)).toBe(true);
  });
});

describe('restoring mana', () => {
  it('gives back no more than was spent', () => {
    const spend = spell('spend', 'ally', [{ type: 'heal', amount: 1 }], { cost: { mana: 100 } });
    const recover = spell('recover', 'self', [
      { type: 'restoreResource', resource: 'mana', amount: 500 },
    ]);
    const { run, cast, unit } = spellFight([spend, recover]);
    const held = () => unit('healer').resources.mana!.amount;
    cast('spend');
    expect(held()).toBe(700);
    run(1500);
    cast('recover', 'healer');
    expect(held()).toBe(800);
  });
});

describe('the combat log', () => {
  it('lists a health cost, but not each share a debt takes', () => {
    const { run, cast, events } = fight();
    cast('give');
    run(1500);
    cast('borrow');
    run(3000);
    const lines = combatLog(events(), {
      unitName: (id) => id,
      actionName: (id) => id,
      channelledIds: new Set(),
      steadyIds: new Set(),
    }).map((entry) => entry.text);
    expect(lines.filter((line) => line.includes('health'))).toEqual([
      'give costs healer 150 health',
    ]);
  });
});
