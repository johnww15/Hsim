import { describe, expect, it } from 'vitest';
import { combatLog, summarise } from '../../../analytics';
import { createEncounterRules, firstFight, type FightAction } from '../../../encounters';
import { Simulation } from '../../../simulation';
import { abilitySchema } from '../../types/schema';

// Made-up abilities, to show the mechanics belong to no class in particular.
const spell = (id: string, target: string, effects: object[]) =>
  abilitySchema.parse({ id, name: id, target, castMs: 0, cooldownMs: 0, effects });

const abilities = [
  spell('transfer', 'ally', [{ type: 'transferHealth', amount: 100 }]),
  spell('level', 'party', [{ type: 'equaliseHealth' }]),
];

const party = ['tank', 'archer', 'mage', 'rogue', 'healer'];

/** Everyone starts on the health given, so no test depends on an earlier step. */
function fight(health: Record<string, number>) {
  const rules = createEncounterRules({ ...firstFight, abilities, mechanics: [] });
  const simulation = new Simulation(rules, 1);
  simulation.start();
  const unit = (id: string) => simulation.state.units[id]!;
  for (const id of party) {
    unit(id).health = health[id] ?? unit(id).maxHealth;
  }
  const cast = (abilityId: string, targetId = 'tank') => {
    const action: FightAction = { type: 'cast', abilityId, targetId };
    simulation.dispatch(action);
  };
  const total = () => party.reduce((sum, id) => sum + unit(id).health, 0);
  const events = () => simulation.state.events;
  const refusals = () =>
    events().flatMap((event) => (event.type === 'castRejected' ? [event.reason] : []));
  return { cast, unit, total, events, refusals };
}

const hurt = { tank: 500, archer: 300, rogue: 450, healer: 300 };

describe('transferring health', () => {
  it('takes it from the healthiest ally, creating none', () => {
    const { cast, unit, total } = fight(hurt);
    const before = total();
    cast('transfer');
    expect(unit('tank').health).toBe(600);
    // The mage, the only one full.
    expect(unit('mage').health).toBe(500);
    expect(total()).toBe(before);
  });

  it('gives no more than the target can hold', () => {
    const { cast, unit } = fight({ tank: 970, archer: 300 });
    cast('transfer');
    expect(unit('tank').health).toBe(1000);
  });

  it('is refused for whoever is already best off', () => {
    const { cast, refusals } = fight(hurt);
    cast('transfer', 'mage');
    expect(refusals()).toEqual(['nobodyHealthier']);
  });
});

describe('equalising health', () => {
  it('brings the living to the same share of their health', () => {
    const { cast, unit, total } = fight({ ...hurt, mage: 0 });
    const before = total();
    cast('level');
    const living = party.filter((id) => id !== 'mage');
    const shares = living.map((id) => unit(id).health / unit(id).maxHealth);
    for (const share of shares) {
      expect(share).toBeCloseTo(shares[0]!);
    }
    expect(unit('mage').health).toBe(0);
    expect(total()).toBeCloseTo(before);
  });

  it('is refused when everyone is already even', () => {
    const { cast, refusals } = fight({});
    cast('level');
    expect(refusals()).toEqual(['nothingToBalance']);
  });
});

describe('moved health', () => {
  it('is listed, and counted apart from healing', () => {
    const { cast, events } = fight(hurt);
    cast('transfer');
    const { abilities: rows, effective } = summarise(events(), 'healer', party);
    expect(rows).toEqual([expect.objectContaining({ id: 'transfer', moved: 100 })]);
    expect(effective).toBe(0);
    const lines = combatLog(events(), {
      unitName: (id) => id,
      actionName: (id) => id,
      channelledIds: new Set(),
      steadyIds: new Set(),
    }).map((entry) => entry.text);
    expect(lines).toContain('transfer moves 100 health from mage to tank');
  });
});
