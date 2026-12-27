import { describe, expect, it } from 'vitest';
import type { Unit } from '../../entities';
import { Simulation } from '../../simulation';
import { createEncounterRules } from '../behaviours/encounterRules';
import { firstFight } from './firstFight';

const missing = (unit: Unit) => unit.maxHealth - unit.health;

/** Plays with a simple habit: cast Heal on whoever `choose` picks. */
function play(choose: (party: Unit[]) => Unit | undefined) {
  const simulation = new Simulation(createEncounterRules(firstFight), 1);
  simulation.start();
  while (simulation.status === 'running') {
    const units = Object.values(simulation.state.units);
    const healer = simulation.state.units.healer!;
    const target = choose(units.filter((unit) => unit.team === 'party' && unit.health > 0));
    const free = !healer.casting && simulation.now >= healer.gcdEndsAt;
    if (free && target && missing(target) >= 200) {
      simulation.dispatch({ type: 'cast', abilityId: 'heal', targetId: target.id });
    }
    simulation.advance(100);
  }
  return simulation;
}

const mostHurt = (party: Unit[]) => [...party].sort((a, b) => missing(b) - missing(a))[0];

describe('first fight', () => {
  it('is lost quickly without healing', () => {
    const simulation = play(() => undefined);

    expect(simulation.status).toBe('failed');
    expect(simulation.now).toBeLessThan(15_000);
  });

  it('can be won by healing whoever is most hurt', () => {
    const simulation = play(mostHurt);

    expect(simulation.status).toBe('completed');
  });
});
