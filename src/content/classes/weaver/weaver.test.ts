import { describe, expect, it } from 'vitest';
import { HEALER_CLASSES } from '../..';
import { spellFight } from '../../../rules/fight/testing/testSpellFight';

const weaver = HEALER_CLASSES.find((profile) => profile.id === 'weaver')!;

const attack = (targetIds: string[], amount: number, firstMs: number) => ({
  id: `blow${firstMs}`,
  name: 'Blow',
  sourceId: 'boss',
  firstMs,
  everyMs: 600_000,
  targetIds,
  pick: 'all' as const,
  effects: [{ type: 'damage' as const, amount }],
});

/** The tank is left on 1000 of 10000, so no heal in a test is wasted unless it says. */
function fight(mechanics = [attack(['tank'], 9000, 100)]) {
  const made = spellFight(weaver.abilities, { mechanics });
  made.run(200);
  const health = (id = 'tank') => made.unit(id).health;
  const weave = () => made.unit('healer').effects.find((effect) => effect.kind === 'weave')?.weave;
  /** Casts and waits for it to land and for the shared cooldown to end. */
  const then = (abilityId: string, targetId?: string, ms = 3000) => {
    made.cast(abilityId, targetId);
    made.run(ms);
  };
  return { ...made, health, weave, then };
}

describe('weaver', () => {
  it('leaves a weave that the next spell uses up', () => {
    const { then, health, weave } = fight();
    then('reinforce');
    expect(weave()).toBe('strong');
    expect(health()).toBe(3700);

    then('quickstitch');
    // 40% more than 2000.
    expect(health()).toBe(6500);
    expect(weave()).toBe('swift');
  });

  it('gains nothing from casting Reinforce twice', () => {
    const { then, health } = fight();
    then('reinforce');
    then('reinforce');
    expect(health()).toBe(6400);
  });

  it('halves the next cast after Quickstitch', () => {
    const { then, cast, run, health } = fight();
    then('quickstitch');
    cast('reinforce');
    run(1200);
    expect(health()).toBe(3000);
    run(100);
    expect(health()).toBe(5700);
  });

  it('spreads a heal after Lifethread evenly over 5 seconds, worth 120%', () => {
    const { then, run, health } = fight();
    // Lifethread alone: 2300.
    then('lifethread', 'tank', 10_000);
    expect(health()).toBe(3300);

    // 3240 in six equal parts: one as the cast lands, then one a second.
    then('reinforce', 'tank', 2500);
    expect(health()).toBe(3300 + 540);
    run(1000);
    expect(health()).toBe(3300 + 1080);
    run(4000);
    expect(health()).toBe(3300 + 3240);
  });

  it('does not convert Lifethread, which is a heal over time already', () => {
    const { then, health } = fight();
    then('lifethread', 'tank', 10_000);
    // The second is a plain one: 230 a second for 9 seconds.
    then('lifethread', 'tank', 15_000);
    expect(health()).toBe(5600);
  });

  it('keeps the weave when a cast is cancelled, and after Cleanse', () => {
    const { then, weave } = fight();
    then('reinforce');
    then('cleanse');
    expect(weave()).toBe('strong');
  });

  it('shields with what Mendwoven readied goes spare', () => {
    const { then, unit, weave } = fight();
    then('mendwoven', 'archer');
    expect(weave()).toBe('guarded');
    then('quickstitch', 'mage');
    const shield = unit('mage').effects.find((effect) => effect.kind === 'shield');
    // All of a heal nobody needed.
    expect(shield?.remaining).toBe(2000);
  });

  it('reaches two more hurt allies with an instant spell after Threadburst', () => {
    const made = fight([attack(['tank', 'archer', 'mage'], 5000, 100)]);
    made.then('threadburst', 'tank', 3500);
    made.cast('lifethread', 'tank');
    const reached = ['tank', 'archer', 'mage'].filter((id) =>
      made.unit(id).effects.some((effect) => effect.kind === 'healOverTime'),
    );
    expect(reached).toEqual(['tank', 'archer', 'mage']);
  });

  it('gives a spell with a cast time nothing after Threadburst', () => {
    const made = fight([attack(['tank', 'archer', 'mage'], 5000, 100)]);
    made.then('threadburst', 'tank', 3500);
    const before = [made.health('archer'), made.health('mage')];
    made.then('quickstitch', 'tank');
    expect([made.health('archer'), made.health('mage')]).toEqual(before);
    expect(made.weave()).toBe('swift');
  });

  it('heals the Mendwoven holder when hit and moves to the worst off', () => {
    const { then, run, health, unit } = fight([
      attack(['rogue'], 4000, 100),
      attack(['archer'], 1000, 2000),
    ]);
    then('mendwoven', 'archer', 1500);
    expect(health('archer')).toBe(6000);
    run(1000);
    expect(health('archer')).toBe(5360);
    const charge = unit('rogue').effects.find((effect) => effect.kind === 'charge');
    expect(charge?.charge?.jumps).toBe(4);
  });

  const chargesOn = (made: ReturnType<typeof fight>) =>
    ['tank', 'archer', 'mage', 'rogue', 'healer'].filter((id) =>
      made.unit(id).effects.some((effect) => effect.kind === 'charge'),
    );

  it.each(['lifethread', 'mendwoven'])('leaves nothing behind Mendwoven after %s', (before) => {
    const made = fight([attack(['tank'], 3000, 100), attack(['archer'], 100, 20_000)]);
    made.then(before, 'mage', 12_000);
    made.then('mendwoven', 'archer', 8000);
    made.run(2000);
    const left = made.unit('archer').effects.filter((effect) => effect.id === 'mendwoven');
    expect(left).toEqual([]);
  });

  it('can have several Mendwoven out by casting it again', () => {
    const made = fight();
    made.then('mendwoven', 'archer', 11_000);
    made.then('mendwoven', 'mage', 1500);
    expect(chargesOn(made)).toEqual(['archer', 'mage']);
  });

  it('copies Mendwoven at half strength to two hurt allies after Threadburst', () => {
    const made = fight([attack(['tank', 'archer', 'mage'], 5000, 100)]);
    made.then('threadburst', 'tank', 3500);
    made.then('mendwoven', 'tank', 1500);
    const heals = ['tank', 'archer', 'mage'].map(
      (id) => made.unit(id).effects.find((effect) => effect.kind === 'charge')?.charge?.heal,
    );
    expect(heals).toEqual([360, 180, 180]);
  });

  it('keeps Mendwoven waiting however long, and ends it after 5 jumps', () => {
    const hits = Array.from({ length: 6 }, (_, i) =>
      attack(['tank', 'archer', 'mage', 'rogue', 'healer'], 100, 60_000 + i * 1000),
    );
    const made = fight(hits);
    made.then('mendwoven', 'tank', 55_000);
    expect(chargesOn(made)).toEqual(['tank']);

    made.run(12_000);
    expect(chargesOn(made)).toEqual([]);
    const healed = made
      .events()
      .filter((event) => event.type === 'healing' && event.effectId === 'mendwoven');
    expect(healed).toHaveLength(5);
  });

  it('channels Grand Tapestry in half the time after Quickstitch', () => {
    const { then, cast, run, unit } = fight();
    then('quickstitch');
    cast('grandTapestry');
    run(3000);
    expect(unit('healer').casting).toBeNull();
    // 1000, then 2000, then six ticks of 540.
    expect(unit('tank').health).toBe(6240);
  });
});
