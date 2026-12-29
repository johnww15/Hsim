import { describe, expect, it } from 'vitest';
import { summarise } from '../../analytics';
import { createEncounterRules, firstFight, type FightAction } from '../../encounters';
import { Simulation } from '../../simulation';
import { abilitySchema } from '../types/schema';

const smite = abilitySchema.parse({
  id: 'smite',
  name: 'Smite',
  target: 'enemy',
  castMs: 0,
  cooldownMs: 0,
  effects: [{ type: 'damage', amount: 50 }],
});

function fight() {
  const rules = createEncounterRules({ ...firstFight, abilities: [smite], mechanics: [] });
  const simulation = new Simulation(rules, 1);
  simulation.start();
  const run = (ms: number) => {
    for (let passed = 0; passed < ms; passed += 100) {
      simulation.tick(100);
    }
  };
  const cast = (targetId: string) => {
    const action: FightAction = { type: 'cast', abilityId: 'smite', targetId };
    simulation.dispatch(action);
  };
  const boss = () => simulation.state.units.boss!;
  const lost = () => boss().maxHealth - boss().health;
  return { run, cast, lost, events: () => simulation.state.events };
}

describe('an attack', () => {
  it.each([
    ['nothing', ''],
    ['an ally', 'tank'],
    ['the boss', 'boss'],
  ])('hits the boss with %s selected', (_, selected) => {
    const { cast, lost } = fight();
    cast(selected);
    expect(lost()).toBe(50);
  });

  it('is queued like any other press', () => {
    const { run, cast, lost } = fight();
    cast('');
    run(1300);
    cast('');
    expect(lost()).toBe(50);
    run(200);
    expect(lost()).toBe(100);
  });

  it('counts as damage in the results, apart from what the party takes', () => {
    const { cast, events } = fight();
    cast('');
    const { abilities, units } = summarise(events(), 'healer', ['tank', 'healer']);
    expect(abilities).toEqual([expect.objectContaining({ id: 'smite', uses: 1, damage: 50 })]);
    expect(units.map((unit) => unit.damageTaken)).toEqual([0, 0]);
  });
});
