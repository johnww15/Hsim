import { describe, expect, it } from 'vitest';
import { Simulation } from '../../simulation';
import { createEncounterRules } from '../behaviours/encounterRules';
import { firstFight } from './firstFight';

function play(healWhenHurtBy: number | null) {
  const simulation = new Simulation(createEncounterRules(firstFight), 1);
  simulation.start();
  while (simulation.status === 'running') {
    const tank = simulation.state.units.tank!;
    const healer = simulation.state.units.healer!;
    const free = !healer.casting && simulation.now >= healer.gcdEndsAt;
    if (healWhenHurtBy !== null && free && tank.maxHealth - tank.health >= healWhenHurtBy) {
      simulation.dispatch({ type: 'cast', abilityId: 'heal', targetId: 'tank' });
    }
    simulation.advance(100);
  }
  return simulation;
}

describe('first fight', () => {
  it('is lost quickly without healing', () => {
    const simulation = play(null);

    expect(simulation.status).toBe('failed');
    expect(simulation.now).toBeLessThan(15_000);
  });

  it('can be won by healing', () => {
    expect(play(200).status).toBe('completed');
  });
});
