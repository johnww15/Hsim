import { describe, expect, it } from 'vitest';
import { testSpell, spellFight } from '@/rules/fight/testing/testSpellFight';

const shield = testSpell(
  'testShield',
  'ally',
  [{ type: 'shield', amount: 100, durationMs: 5000, refund: { resource: 'mana', amount: 30 } }],
  { cost: { mana: 60 }, offGcd: true },
);
const hit = (id: `test${string}`, amount: number) =>
  testSpell(id, 'ally', [{ type: 'damage', amount }], { offGcd: true });

function fight() {
  const { run, cast, unit } = spellFight([shield, hit('testHit', 100), hit('testGraze', 99)]);
  const mana = () => unit('healer').resources.mana!.amount;
  return { run, cast, mana, full: mana() };
}

describe('a shield with a refund', () => {
  it('pays its caster back once damage uses it all up', () => {
    const { cast, mana, full } = fight();
    cast('testShield');
    cast('testHit');
    expect(mana()).toBe(full - 30);
  });

  it('pays nothing while any of it is left', () => {
    const { cast, mana, full } = fight();
    cast('testShield');
    cast('testGraze');
    expect(mana()).toBe(full - 60);
  });

  it('pays nothing when it runs out of time or is replaced', () => {
    const { run, cast, mana, full } = fight();
    cast('testShield');
    cast('testShield');
    expect(mana()).toBe(full - 120);
    run(5000);
    // Only what comes back on its own.
    expect(mana()).toBeLessThan(full - 30);
  });
});
