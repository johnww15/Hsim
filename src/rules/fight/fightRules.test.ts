import { describe, expect, it } from 'vitest';
import { Simulation } from '@/rules/clock';
import { createEncounterRules } from './encounterRules';
import { strike, testEncounter } from './testing/testEncounter';
import { eventsOf, fight, heal, quick, unit } from './testing/testFight';

describe('mana regeneration', () => {
  it('restores mana every second up to the maximum', () => {
    const units = testEncounter.units.map((unit) =>
      unit.id === 'healer' ? { ...unit, resources: { mana: { max: 300, perSecond: 30 } } } : unit,
    );
    const simulation = fight({ units, mechanics: [] });
    simulation.dispatch(quick);
    simulation.advance(1000);
    expect(unit(simulation, 'healer').resources.mana!.amount).toBe(280);

    simulation.advance(5000);
    expect(unit(simulation, 'healer').resources.mana!.amount).toBe(300);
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
    expect(unit(simulation, 'healer').resources.mana!.amount).toBe(300);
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
    expect(unit(simulation, 'healer').resources.mana!.amount).toBe(300);
  });

  it('goes on when someone dies who does not have to survive', () => {
    const units = [
      ...testEncounter.units,
      {
        id: 'mage',
        name: 'Mage',
        team: 'group' as const,
        maxHealth: 100,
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
