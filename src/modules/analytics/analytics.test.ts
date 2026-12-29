import { describe, expect, it } from 'vitest';
import { createEncounterRules, type FightAction } from '../encounters';
import { testEncounter } from '../encounters/behaviours/testEncounter';
import { Simulation } from '../simulation';
import { combatLog, summarise } from './index';

/** Unhealed until 1s, then two instant heals, the second during the cooldown. */
function played() {
  const simulation = new Simulation(createEncounterRules(testEncounter), 1);
  simulation.start();
  simulation.advance(1000);
  const quick: FightAction = { type: 'cast', abilityId: 'quick', targetId: 'tank' };
  simulation.dispatch(quick);
  simulation.advance(5000);
  return simulation.state.events;
}

describe('statistics', () => {
  it('adds up healing, mana, damage and deaths', () => {
    const summary = summarise(played(), 'healer', ['tank', 'healer']);

    expect(summary).toMatchObject({ effective: 100, overheal: 0, mana: 50 });
    expect(summary.abilities).toEqual([
      expect.objectContaining({ id: 'quick', uses: 1, mana: 50, effective: 100 }),
    ]);
    expect(summary.units[0]).toMatchObject({ id: 'tank', damageTaken: 1100, diedAt: 6000 });
  });
});

describe('combat log', () => {
  const context = {
    unitName: (id: string) => id,
    actionName: (id: string) => id,
    channelledIds: new Set<string>(),
    steadyIds: new Set<string>(),
  };

  it('lists what happened in time order', () => {
    const log = combatLog(played(), context);
    const times = log.map((entry) => entry.time);

    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(log.map((entry) => entry.text)).toContain('quick heals tank for 100');
    expect(log.at(-1)?.text).toBe('tank dies');
  });

  it('leaves out steady damage', () => {
    const steadyIds = new Set(testEncounter.mechanics.map((entry) => entry.id));
    const log = combatLog(played(), { ...context, steadyIds });

    expect(log.filter((entry) => entry.text.includes('hits'))).toEqual([]);
  });
});
