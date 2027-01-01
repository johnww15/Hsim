import { describe, expect, it } from 'vitest';
import { summarise } from '@/rules/reports';
import { GROUP, testSpell, spellFight } from '@/rules/fight/testing/testSpellFight';

const bossHit = testSpell('testBossHit', 'enemy', [{ type: 'damage', amount: 50 }]);

function fight() {
  const { run, cast, unit, events } = spellFight([bossHit]);
  const lost = () => unit('boss').maxHealth - unit('boss').health;
  return { run, cast: (targetId: string) => cast('testBossHit', targetId), lost, events };
}

describe('an attack', () => {
  it.each([
    ['nothing', ''],
    ['an ally', 'tank'],
    ['the boss', 'boss'],
  ])('hits the boss with %s selected', (_, selected) => {
    const { cast, lost } = fight();
    cast(selected);
    expect(lost()).toBe(50);
  });

  it('is queued like any other press', () => {
    const { run, cast, lost } = fight();
    cast('');
    run(1300);
    cast('');
    expect(lost()).toBe(50);
    run(200);
    expect(lost()).toBe(100);
  });

  it('counts as damage in the results, apart from what the group takes', () => {
    const { cast, events } = fight();
    cast('');
    const { abilities, units } = summarise(events(), 'healer', ['tank', 'healer']);
    expect(abilities).toEqual([
      expect.objectContaining({ id: 'testBossHit', uses: 1, damage: 50 }),
    ]);
    expect(units.map((unit) => unit.damageTaken)).toEqual([0, 0]);
  });
});

const hot = { type: 'healOverTime', amount: 10, durationMs: 30_000 };

const spreading = [
  testSpell('testAllyHot', 'ally', [hot]),
  testSpell('testGroupHot', 'group', [hot]),
  testSpell('testReachingHot', 'ally', [hot], { extraTargets: 2 }),
  testSpell('testReadySpread', 'self', [{ type: 'spreadNext', extraTargets: 1 }]),
  // A direct heal that also readies the next heal over time to spread.
  testSpell('testHealThenSpread', 'ally', [
    { type: 'heal', amount: 1 },
    { type: 'spreadNext', extraTargets: 1 },
  ]),
];

function spreadFight() {
  const { run, cast, unit } = spellFight(spreading);
  const effectsOn = (id: string) => unit(id).effects.map((effect) => effect.id);
  return {
    /** Casts, then waits out the shared cooldown. */
    cast: (abilityId: string, targetId = 'tank') => {
      cast(abilityId, targetId);
      run(1500);
    },
    effectsOn,
    holders: (abilityId: string) => GROUP.filter((id) => effectsOn(id).includes(abilityId)),
  };
}

describe('a heal over time that reaches further', () => {
  it('lands on the target and others who do not have it yet', () => {
    const { cast, holders } = spreadFight();
    cast('testReachingHot');
    expect(holders('testReachingHot')).toHaveLength(3);
    expect(holders('testReachingHot')).toContain('tank');
    cast('testReachingHot');
    expect(holders('testReachingHot')).toHaveLength(5);
  });

  it('reaches further still with a spread readied', () => {
    const { cast, holders } = spreadFight();
    cast('testReadySpread');
    cast('testReachingHot');
    expect(holders('testReachingHot')).toHaveLength(4);
  });

  it('can have a spread readied by an ability aimed at an ally', () => {
    const { cast, effectsOn, holders } = spreadFight();
    cast('testHealThenSpread', 'mage');
    expect(effectsOn('healer')).toEqual(['testHealThenSpread']);
    cast('testAllyHot');
    expect(holders('testAllyHot')).toHaveLength(2);
  });

  it('keeps a spread through a heal that already reaches the group', () => {
    const { cast, effectsOn } = spreadFight();
    cast('testHealThenSpread');
    cast('testGroupHot');
    expect(effectsOn('healer')).toContain('testHealThenSpread');
  });

  it.each([
    ['aimed at the group', 'group', [hot]],
    ['without healing over time', 'ally', [{ type: 'heal', amount: 10 }]],
  ])('cannot be asked of an ability %s', (_, target, effects) => {
    expect(() => testSpell('testInvalid', target, effects, { extraTargets: 2 })).toThrow(
      'Only a heal over time on one ally can reach more',
    );
  });
});
