import { describe, expect, it } from 'vitest';
import { createEncounterRules, firstFight, type FightAction } from '../../../encounters';
import { Simulation } from '../../../simulation';
import { abilitySchema } from '../../types/schema';

// Made-up abilities, to show the mechanics belong to no class in particular.
const spell = (id: string, target: 'ally' | 'self' | 'party', effects: object[]) =>
  abilitySchema.parse({
    id,
    name: id,
    target,
    cost: { mana: 0 },
    castMs: 0,
    cooldownMs: 0,
    effects,
  });

const hot = { type: 'healOverTime', amount: 10, durationMs: 10_000 };

const abilities = [
  spell('renew', 'ally', [hot]),
  spell('chorus', 'party', [hot]),
  spell('hasten', 'party', [{ type: 'compress', durationMs: 2000 }]),
  // A direct heal that also readies the next heal over time to spread.
  spell('herald', 'ally', [
    { type: 'heal', amount: 1 },
    { type: 'spreadNext', extraTargets: 1 },
  ]),
];

function fight() {
  const rules = createEncounterRules({
    ...firstFight,
    abilities,
    enrage: undefined,
    mechanics: [],
  });
  const simulation = new Simulation(rules, 1);
  simulation.start();
  const run = (ms: number) => {
    for (let passed = 0; passed < ms; passed += 100) {
      simulation.tick(100);
    }
  };
  const cast = (abilityId: string, targetId = 'tank') => {
    const action: FightAction = { type: 'cast', abilityId, targetId };
    simulation.dispatch(action);
    run(1500);
  };
  const effectsOn = (id: string) => simulation.state.units[id]!.effects.map((effect) => effect.id);
  const refusals = () =>
    simulation.state.events.flatMap((event) =>
      event.type === 'castRejected' ? [event.reason] : [],
    );
  return { cast, effectsOn, refusals };
}

const everyone = ['tank', 'archer', 'mage', 'rogue', 'healer'];

describe('class mechanics in other abilities', () => {
  it('compresses a whole party at once', () => {
    const { cast, effectsOn, refusals } = fight();
    cast('hasten');
    expect(refusals()).toEqual(['noHealingOverTime']);

    cast('chorus');
    cast('hasten');
    expect(everyone.map(effectsOn)).toEqual(everyone.map(() => ['hasten']));
  });

  it('readies a spread from an ability aimed at an ally', () => {
    const { cast, effectsOn } = fight();
    cast('herald', 'mage');
    expect(effectsOn('healer')).toEqual(['herald']);

    cast('renew');
    expect(everyone.filter((id) => effectsOn(id).includes('renew'))).toHaveLength(2);
  });

  it('keeps a spread through a heal that already reaches the party', () => {
    const { cast, effectsOn } = fight();
    cast('herald');
    cast('chorus');
    expect(effectsOn('healer')).toContain('herald');
  });

  it('refuses two effects that would each replace the other', () => {
    expect(() => spell('clash', 'ally', [hot, { type: 'compress', durationMs: 2000 }])).toThrow(
      'only one healOverTime effect',
    );
  });
});
