import { describe, expect, it } from 'vitest';
import { firstFight, HEALER_CLASSES } from '../..';
import { GROUP, testSpell, spellFight } from '../../../rules/fight/testing/testSpellFight';

const chronomender = HEALER_CLASSES.find((profile) => profile.id === 'chronomender')!;

/** The tank alone takes one large hit, then nothing, so only healing moves them. */
const opening = [
  {
    id: 'blow',
    name: 'Blow',
    sourceId: 'boss',
    firstMs: 100,
    everyMs: 600_000,
    targetIds: ['tank'],
    pick: 'all' as const,
    effects: [{ type: 'damage' as const, amount: 9000 }],
  },
];

function fight(mechanics = opening) {
  const made = spellFight(chronomender.abilities, { mechanics });
  const health = () => made.unit('tank').health;
  made.run(200);
  return { ...made, health };
}

describe('chronomender', () => {
  it.each([
    ['quicken', 400, 400 + 360 + 320 + 280 + 240, 11_000],
    ['foresight', 40, 40 + 40 + 80 + 100 + 140, 11_000],
    ['tempo', 200, 1000, 11_000],
    ['aeon', 100, 500, 23_000],
  ])('%s heals at once, then on its own schedule', (abilityId, first, early, lasts) => {
    const { run, cast, health } = fight();
    cast(abilityId);
    expect(health()).toBe(1000 + first);

    run(4000);
    expect(health()).toBe(1000 + early);
    run(lasts);
    expect(health()).toBe(1000 + 2400);
  });

  it('collapses what is still to come into two seconds, gaining nothing', () => {
    const { run, cast, health } = fight();
    cast('quicken');
    run(2000);
    cast('aeon');
    run(2000);
    expect(health()).toBe(2900);

    cast('collapse');
    // A third of the 2900 still to come, at once.
    expect(health()).toBe(2900 + 967);
    run(2000);
    // All of both heals, with nothing added and nothing lost.
    expect(health()).toBe(1000 + 2400 + 2400);
    run(30_000);
    expect(health()).toBe(1000 + 2400 + 2400);
  });

  it('ticks any heal over time on cast and every second, unless told otherwise', () => {
    const soothe = firstFight.abilities.find((ability) => ability.id === 'soothe')!;
    expect(soothe.effects[0]).toMatchObject({ everyMs: 1000, onCast: true });
  });

  it('ripples the healing still to come to those hurt, gaining nothing', () => {
    const { run, cast, health, unit } = fight();
    // On the mage, who is at full health and has no use for it.
    cast('tempo', 'mage');
    run(1500);
    const owed = unit('mage').effects[0]!.remaining;

    cast('ripple');
    expect(unit('mage').effects).toEqual([]);
    run(4000);
    expect(health()).toBe(1000 + owed);
  });

  it('keeps the healing where it is when there is nowhere for it to go', () => {
    const idle = fight([]);
    idle.cast('ripple');
    expect(idle.refusals()).toEqual(['noHealingOverTime']);

    idle.run(1500);
    idle.cast('tempo', 'mage');
    idle.run(1500);
    idle.cast('ripple');
    expect(idle.refusals()).toEqual(['noHealingOverTime', 'nobodyHurt']);
    expect(idle.unit('mage').effects).toHaveLength(1);
  });

  it('echoes the next heal over time to two more allies without it, only once', () => {
    const { run, cast, unit } = fight();
    const holders = () =>
      ['tank', 'archer', 'mage', 'rogue', 'healer'].filter((id) =>
        unit(id).effects.some((effect) => effect.id === 'tempo'),
      );
    cast('tempo', 'mage');
    run(1500);
    cast('echo');
    run(1500);
    expect(unit('healer').effects.map((effect) => effect.kind)).toEqual(['spread']);

    cast('tempo', 'tank');
    // The tank asked for, the mage from before, and two who did not have it.
    expect(holders()).toHaveLength(4);
    expect(holders()).toEqual(expect.arrayContaining(['tank', 'mage']));
    expect(unit('healer').effects.some((effect) => effect.kind === 'spread')).toBe(false);

    run(1500);
    cast('quicken', 'rogue');
    const quickened = ['tank', 'archer', 'mage', 'healer'].filter((id) =>
      unit(id).effects.some((effect) => effect.id === 'quicken'),
    );
    expect(quickened).toEqual([]);
  });

  it('keeps an echo through a spell that is not a heal over time', () => {
    const { run, cast, unit } = fight();
    cast('echo');
    run(1500);
    cast('rewind', 'tank');
    run(1500);
    expect(unit('healer').effects.map((effect) => effect.kind)).toEqual(['spread']);
  });

  it('casts echo during the shared wait, without starting one', () => {
    const { run, cast, unit, refusals } = fight();
    cast('echo');
    // Straight after, with no wait.
    cast('tempo');
    expect(refusals()).toEqual([]);
    expect(unit('healer').effects).toEqual([]);

    run(5000);
    cast('quicken');
    cast('echo');
    expect(refusals()).toEqual([]);
    expect(unit('healer').effects.map((effect) => effect.kind)).toContain('spread');
    cast('echo');
    expect(refusals()).toEqual(['onCooldown']);
  });
});

describe('its mechanics in other abilities', () => {
  const hot = { type: 'healOverTime', amount: 10, durationMs: 10_000 };
  const groupHot = testSpell('testGroupHot', 'group', [hot]);
  const groupCompress = testSpell('testGroupCompress', 'group', [
    { type: 'compress', durationMs: 2000 },
  ]);

  it('can compress a whole group at once', () => {
    const { run, cast, unit, refusals } = spellFight([groupHot, groupCompress]);
    cast('testGroupCompress');
    expect(refusals()).toEqual(['noHealingOverTime']);

    cast('testGroupHot');
    run(1500);
    cast('testGroupCompress');
    const held = GROUP.map((id) => unit(id).effects.map((effect) => effect.id));
    expect(held).toEqual(GROUP.map(() => ['testGroupCompress']));
  });

  it('are refused together where each would replace the other', () => {
    expect(() =>
      testSpell('testTwoHots', 'ally', [hot, { type: 'compress', durationMs: 2000 }]),
    ).toThrow('only one healOverTime effect');
  });
});
