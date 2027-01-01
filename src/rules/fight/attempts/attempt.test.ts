import { describe, expect, it } from 'vitest';
import { Simulation } from '@/rules/clock';
import { createEncounterRules } from '@/rules/fight/encounterRules';
import { testEncounter } from '@/rules/fight/testing/testEncounter';
import type { Encounter } from '@/rules/fight/schema';
import { attemptSchema, pressesIn, refusalsIn, skippedCasts, type Attempt } from './attempt';

/** Plays two heals and one press that is too early, then lets the fight end. */
function playAttempt(): Attempt {
  const simulation = new Simulation(createEncounterRules(testEncounter), 1);
  simulation.start();
  const heal = { type: 'cast', abilityId: 'heal', targetId: 'tank' } as const;
  simulation.dispatch(heal);
  simulation.advance(100);
  simulation.dispatch(heal);
  simulation.advance(2400);
  simulation.dispatch(heal);
  simulation.advance(60_000);

  return {
    version: 18,
    seed: 1,
    encounter: testEncounter,
    actions: [...simulation.recording],
    refused: refusalsIn(simulation.state.events),
  };
}

function replay(attempt: Attempt, encounter: Encounter) {
  const simulation = new Simulation(createEncounterRules(encounter), attempt.seed);
  simulation.startReplay(attempt.actions);
  simulation.advance(60_000);
  return skippedCasts(attempt, simulation.state.events);
}

describe('attempts', () => {
  it('survive being saved as text', () => {
    const attempt = playAttempt();

    expect(attemptSchema.parse(JSON.parse(JSON.stringify(attempt)))).toEqual(attempt);
  });

  it('skip nothing when the configuration is unchanged', () => {
    const attempt = playAttempt();

    expect(attempt.refused).toHaveLength(1);
    expect(replay(attempt, attempt.encounter)).toEqual([]);
  });

  it('give every press, marking the ones that did nothing', () => {
    const presses = pressesIn(playAttempt());

    expect(presses.map((press) => [press.time, press.refused !== undefined])).toEqual([
      [0, false],
      [100, true],
      [2500, false],
    ]);
  });

  it('list casts that are no longer possible', () => {
    const attempt = playAttempt();
    const abilities = attempt.encounter.abilities.map((ability) => ({
      ...ability,
      cost: { mana: 200 },
    }));

    expect(replay(attempt, { ...attempt.encounter, abilities })).toEqual([
      { time: 2500, abilityId: 'heal', reason: 'notEnough:mana' },
    ]);
  });
});
