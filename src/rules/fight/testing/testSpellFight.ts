import { abilitySchema, type Ability } from '@/rules/casting';
import { Simulation } from '@/rules/clock';
import type { Encounter } from '@/rules/fight/schema';
import { firstFight } from '@/content/bosses/firstBoss';
import { createEncounterRules, type FightAction } from '@/rules/fight/encounterRules';

/** The first fight's group, for tests of what an ability does to them. */
export const GROUP = ['tank', 'archer', 'mage', 'rogue', 'healer'];

/**
 * A made-up instant ability, free unless a test gives it a cost. No player can
 * get one. They show what the engine does whichever abilities the classes have,
 * so their names say what they do and begin with "test". Where a real ability
 * comes to do the same, a test may use that instead.
 */
export const testSpell = (
  id: `test${string}`,
  target: string,
  effects: object[],
  extra: object = {},
) => abilitySchema.parse({ id, name: id, target, castMs: 0, cooldownMs: 0, effects, ...extra });

/** The first fight with these abilities and, unless a test adds some, no attacks. */
export function spellFight(abilities: Ability[], changes: Partial<Encounter> = {}) {
  const encounter = { ...firstFight, enrage: undefined, mechanics: [], abilities, ...changes };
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
  const events = () => simulation.state.events;
  const refusals = () =>
    events().flatMap((event) => (event.type === 'castRejected' ? [event.reason] : []));
  return { simulation, run, cast, unit, events, refusals };
}
