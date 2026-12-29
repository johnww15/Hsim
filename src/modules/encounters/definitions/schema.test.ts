import { describe, expect, it } from 'vitest';
import { testEncounter } from '../behaviours/testEncounter';
import { parseEncounter } from './schema';

describe('parseEncounter', () => {
  it('accepts a valid encounter', () => {
    expect(parseEncounter(testEncounter)).toEqual(testEncounter);
  });

  it.each([
    ['an unknown field', { extra: true }, /extra/],
    ['a negative number', { gcdMs: -1 }, /gcdMs/],
    ['a missing unit', { healerId: 'ghost' }, /No unit has the id "ghost"/],
    ['no enemy', { units: testEncounter.units.slice(0, 2), mechanics: [] }, /at least one enemy/],
  ])('rejects %s with a readable message', (_, change, message) => {
    expect(() => parseEncounter({ ...testEncounter, ...change })).toThrow(message);
  });

  it('rejects duplicate ids', () => {
    const units = [...testEncounter.units, testEncounter.units[0]];

    expect(() => parseEncounter({ ...testEncounter, units })).toThrow(/Duplicate unit id "tank"/);
  });

  it.each([
    ['part of a hit', { durationMs: 2500, hitEveryMs: 1000 }, /whole number of hits/],
    ['longer than the gap', { durationMs: 2000, hitEveryMs: 1000 }, /before the next one/],
  ])('rejects a burst that is %s', (_, burst, message) => {
    const mechanics = [{ ...testEncounter.mechanics[0]!, burst }];

    expect(() => parseEncounter({ ...testEncounter, mechanics })).toThrow(message);
  });

  it('rejects a channel that ends partway through a tick', () => {
    const abilities = [{ ...testEncounter.abilities[0]!, channel: { tickMs: 1500 } }];

    expect(() => parseEncounter({ ...testEncounter, abilities })).toThrow(/whole number of ticks/);
  });

  it('rejects two lasting effects of one type on an ability', () => {
    const shield = { type: 'shield' as const, amount: 100, durationMs: 8000 };
    const abilities = [{ ...testEncounter.abilities[0]!, effects: [shield, shield] }];

    expect(() => parseEncounter({ ...testEncounter, abilities })).toThrow(/only one shield/);
  });

  it('rejects a cost the healer has no resource for', () => {
    const units = testEncounter.units.map((unit) => ({ ...unit, resources: undefined }));

    expect(() => parseEncounter({ ...testEncounter, units })).toThrow(/The healer has no mana/);
  });
});
