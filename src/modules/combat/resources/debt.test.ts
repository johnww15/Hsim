import { describe, expect, it } from 'vitest';
import { abilitySchema } from '../../abilities';
import { combatLog, fightSeries, summarise } from '../../analytics';
import { createEncounterRules, firstFight, type FightAction } from '../../encounters';
import { encounterSchema } from '../../encounters/definitions/schema';
import type { Unit } from '../../entities';
import { Simulation } from '../../simulation';

// Made-up abilities, to show the mechanics belong to no class in particular.
const spell = (id: string, target: string, effects: object[], cost: object = {}) =>
  abilitySchema.parse({ id, name: id, target, cost, castMs: 0, cooldownMs: 0, effects });

const abilities = [
  spell('strike', 'enemy', [
    { type: 'damage', amount: 50 },
    { type: 'restoreResource', resource: 'debt', amount: 40 },
  ]),
  spell('borrow', 'ally', [{ type: 'heal', amount: 100 }], { debt: 100 }),
  spell('give', 'ally', [{ type: 'heal', amount: 200 }], { health: 150 }),
];

const encounter = {
  ...firstFight,
  units: firstFight.units.map((unit) =>
    unit.id === firstFight.healerId ? { ...unit, resources: { debt: { drain: 0.1 } } } : unit,
  ),
  abilities,
  enrage: undefined,
  mechanics: [],
};

function fight() {
  const simulation = new Simulation(createEncounterRules(encounter), 1);
  simulation.start();
  const run = (ms: number) => {
    for (let passed = 0; passed < ms; passed += 100) {
      simulation.tick(100);
    }
  };
  const cast = (abilityId: string, targetId = 'tank') => {
    const action: FightAction = { type: 'cast', abilityId, targetId };
    simulation.dispatch(action);
  };
  const unit = (id: string) => simulation.state.units[id]!;
  const refusals = () =>
    simulation.state.events.flatMap((event) =>
      event.type === 'castRejected' ? [event.reason] : [],
    );
  const events = () => simulation.state.events;
  run(200);
  return { run, cast, unit, refusals, events, status: () => simulation.status };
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
    const spend = spell('spend', 'ally', [{ type: 'heal', amount: 1 }], { mana: 100 });
    const recover = spell('recover', 'self', [
      { type: 'restoreResource', resource: 'mana', amount: 500 },
    ]);
    const rules = createEncounterRules({ ...firstFight, abilities: [spend, recover] });
    const simulation = new Simulation(rules, 1);
    simulation.start();
    const held = () => simulation.state.units.healer!.resources.mana!.amount;
    simulation.dispatch({ type: 'cast', abilityId: 'spend', targetId: 'tank' });
    expect(held()).toBe(700);
    for (let passed = 0; passed < 1500; passed += 100) {
      simulation.tick(100);
    }
    simulation.dispatch({ type: 'cast', abilityId: 'recover', targetId: 'healer' });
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
