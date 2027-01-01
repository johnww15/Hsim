import { Simulation } from '@/rules/clock';
import type { Encounter } from '@/rules/fight/schema';
import { createEncounterRules, type FightAction } from '@/rules/fight/encounterRules';
import { testEncounter } from './testEncounter';

export const heal = { type: 'cast', abilityId: 'heal', targetId: 'tank' } satisfies FightAction;
export const quick = { type: 'cast', abilityId: 'quick', targetId: 'tank' } satisfies FightAction;

/** A started fight of the test encounter, changed as a test needs. */
export function fight(changes: Partial<Encounter> = {}) {
  const simulation = new Simulation(createEncounterRules({ ...testEncounter, ...changes }), 1);
  simulation.start();
  return simulation;
}

export type Fight = ReturnType<typeof fight>;
export const unit = (simulation: Fight, id: string) => simulation.state.units[id]!;
export const eventsOf = (simulation: Fight, type: string) =>
  simulation.state.events.filter((event) => event.type === type);

/** A fight with no attacks unless given, and helpers to cast on a timetable. */
export function script(changes: Partial<Encounter> = {}) {
  const simulation = fight({ mechanics: [], ...changes });
  const castAt = (time: number, action: FightAction) => {
    simulation.advance(time - simulation.now);
    simulation.dispatch(action);
  };
  const started = () =>
    simulation.state.events.flatMap((event) =>
      event.type === 'castStarted' ? [[event.time, event.abilityId]] : [],
    );
  const refused = () =>
    simulation.state.events.flatMap((event) =>
      event.type === 'castRejected' ? [[event.time, event.reason]] : [],
    );
  return { simulation, castAt, started, refused };
}
