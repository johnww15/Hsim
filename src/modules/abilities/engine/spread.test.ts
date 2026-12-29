import { describe, expect, it } from 'vitest';
import { createEncounterRules, firstFight, type FightAction } from '../../encounters';
import { Simulation } from '../../simulation';
import { abilitySchema } from '../types/schema';

const spell = (id: string, target: string, effects: object[], extra: object = {}) =>
  abilitySchema.parse({ id, name: id, target, castMs: 0, cooldownMs: 0, effects, ...extra });

const hot = { type: 'healOverTime', amount: 10, durationMs: 30_000 };

const abilities = [
  spell('bond', 'ally', [hot], { extraTargets: 2 }),
  spell('ready', 'self', [{ type: 'spreadNext', extraTargets: 1 }]),
];

const party = ['tank', 'archer', 'mage', 'rogue', 'healer'];

function fight() {
  const rules = createEncounterRules({ ...firstFight, abilities, mechanics: [] });
  const simulation = new Simulation(rules, 1);
  simulation.start();
  const cast = (abilityId: string) => {
    const action: FightAction = { type: 'cast', abilityId, targetId: 'tank' };
    simulation.dispatch(action);
    // Past the shared cooldown, ready for the next.
    for (let passed = 0; passed < 1500; passed += 100) {
      simulation.tick(100);
    }
  };
  const holders = () =>
    party.filter((id) =>
      simulation.state.units[id]!.effects.some((effect) => effect.id === 'bond'),
    );
  return { cast, holders };
}

describe('a heal over time that reaches further', () => {
  it('lands on the target and others who do not have it yet', () => {
    const { cast, holders } = fight();
    cast('bond');
    expect(holders()).toHaveLength(3);
    expect(holders()).toContain('tank');
    cast('bond');
    expect(holders()).toHaveLength(5);
  });

  it('reaches further still with a spread readied', () => {
    const { cast, holders } = fight();
    cast('ready');
    cast('bond');
    expect(holders()).toHaveLength(4);
  });

  it.each([
    ['aimed at the party', 'party', [hot]],
    ['without healing over time', 'ally', [{ type: 'heal', amount: 10 }]],
  ])('cannot be asked of an ability %s', (_, target, effects) => {
    expect(() => spell('wrong', target, effects, { extraTargets: 2 })).toThrow(
      'Only a heal over time on one ally can reach more',
    );
  });
});
