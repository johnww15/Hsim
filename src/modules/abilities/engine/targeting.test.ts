import { describe, expect, it } from 'vitest';
import { summarise } from '../../analytics';
import { PARTY, spell, spellFight } from '../../encounters/behaviours/testSpellFight';

const smite = spell('smite', 'enemy', [{ type: 'damage', amount: 50 }]);

function fight() {
  const { run, cast, unit, events } = spellFight([smite]);
  const lost = () => unit('boss').maxHealth - unit('boss').health;
  return { run, cast: (targetId: string) => cast('smite', targetId), lost, events };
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

  it('counts as damage in the results, apart from what the party takes', () => {
    const { cast, events } = fight();
    cast('');
    const { abilities, units } = summarise(events(), 'healer', ['tank', 'healer']);
    expect(abilities).toEqual([expect.objectContaining({ id: 'smite', uses: 1, damage: 50 })]);
    expect(units.map((unit) => unit.damageTaken)).toEqual([0, 0]);
  });
});

const hot = { type: 'healOverTime', amount: 10, durationMs: 30_000 };

const spreading = [
  spell('renew', 'ally', [hot]),
  spell('chorus', 'party', [hot]),
  spell('bond', 'ally', [hot], { extraTargets: 2 }),
  spell('ready', 'self', [{ type: 'spreadNext', extraTargets: 1 }]),
  // A direct heal that also readies the next heal over time to spread.
  spell('herald', 'ally', [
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
    holders: (abilityId: string) => PARTY.filter((id) => effectsOn(id).includes(abilityId)),
  };
}

describe('a heal over time that reaches further', () => {
  it('lands on the target and others who do not have it yet', () => {
    const { cast, holders } = spreadFight();
    cast('bond');
    expect(holders('bond')).toHaveLength(3);
    expect(holders('bond')).toContain('tank');
    cast('bond');
    expect(holders('bond')).toHaveLength(5);
  });

  it('reaches further still with a spread readied', () => {
    const { cast, holders } = spreadFight();
    cast('ready');
    cast('bond');
    expect(holders('bond')).toHaveLength(4);
  });

  it('can have a spread readied by an ability aimed at an ally', () => {
    const { cast, effectsOn, holders } = spreadFight();
    cast('herald', 'mage');
    expect(effectsOn('healer')).toEqual(['herald']);
    cast('renew');
    expect(holders('renew')).toHaveLength(2);
  });

  it('keeps a spread through a heal that already reaches the party', () => {
    const { cast, effectsOn } = spreadFight();
    cast('herald');
    cast('chorus');
    expect(effectsOn('healer')).toContain('herald');
  });

  it.each([
    ['aimed at the party', 'party', [hot]],
    ['without healing over time', 'ally', [{ type: 'heal', amount: 10 }]],
  ])('cannot be asked of an ability %s', (_, target, effects) => {
    expect(() => spell('wrong', target, effects, { extraTargets: 2 })).toThrow(
      'Only a heal over time on one ally can reach more',
    );
  });
});
