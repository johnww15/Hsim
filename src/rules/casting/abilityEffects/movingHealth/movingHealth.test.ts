import { describe, expect, it } from 'vitest';
import { combatLog, summarise } from '../../../reports';
import { GROUP, testSpell, spellFight } from '../../../fight/testing/testSpellFight';

// Made-up abilities, to show the mechanics belong to no class in particular.
const abilities = [
  testSpell('testTransferHealth', 'ally', [{ type: 'transferHealth', amount: 1000 }]),
  testSpell('testEqualiseHealth', 'group', [{ type: 'equaliseHealth' }]),
];

/** Everyone starts on the health given, so no test depends on an earlier step. */
function fight(health: Record<string, number>) {
  const made = spellFight(abilities);
  for (const id of GROUP) {
    made.unit(id).health = health[id] ?? made.unit(id).maxHealth;
  }
  const total = () => GROUP.reduce((sum, id) => sum + made.unit(id).health, 0);
  return { ...made, total };
}

const hurt = { tank: 5000, archer: 3000, rogue: 4500, healer: 3000 };

describe('transferring health', () => {
  it('takes it from the healthiest ally, creating none', () => {
    const { cast, unit, total } = fight(hurt);
    const before = total();
    cast('testTransferHealth');
    expect(unit('tank').health).toBe(6000);
    // The mage, the only one full.
    expect(unit('mage').health).toBe(5000);
    expect(total()).toBe(before);
  });

  it('gives no more than the target can hold', () => {
    const { cast, unit } = fight({ tank: 9700, archer: 3000 });
    cast('testTransferHealth');
    expect(unit('tank').health).toBe(10000);
  });

  it('is refused for whoever is already best off', () => {
    const { cast, refusals } = fight(hurt);
    cast('testTransferHealth', 'mage');
    expect(refusals()).toEqual(['nobodyHealthier']);
  });
});

describe('equalising health', () => {
  it('brings the living to the same share of their health', () => {
    const { cast, unit, total } = fight({ ...hurt, mage: 0 });
    const before = total();
    cast('testEqualiseHealth');
    const living = GROUP.filter((id) => id !== 'mage');
    const shares = living.map((id) => unit(id).health / unit(id).maxHealth);
    for (const share of shares) {
      expect(share).toBeCloseTo(shares[0]!);
    }
    expect(unit('mage').health).toBe(0);
    expect(total()).toBeCloseTo(before);
  });

  it('is refused when everyone is already even', () => {
    const { cast, refusals } = fight({});
    cast('testEqualiseHealth');
    expect(refusals()).toEqual(['nothingToBalance']);
  });
});

describe('moved health', () => {
  it('is listed, and counted apart from healing', () => {
    const { cast, events } = fight(hurt);
    cast('testTransferHealth');
    const { abilities: rows, effective } = summarise(events(), 'healer', GROUP);
    expect(rows).toEqual([expect.objectContaining({ id: 'testTransferHealth', moved: 1000 })]);
    expect(effective).toBe(0);
    const lines = combatLog(events(), {
      unitName: (id) => id,
      actionName: (id) => id,
      channelledIds: new Set(),
      steadyIds: new Set(),
    }).map((entry) => entry.text);
    expect(lines).toContain('testTransferHealth moves 1000 health from mage to tank');
  });
});
