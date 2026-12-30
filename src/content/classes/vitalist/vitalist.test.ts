import { describe, expect, it } from 'vitest';
import { HEALER_CLASSES } from '../..';
import { PARTY, spellFight } from '../../../rules/fight/testing/testSpellFight';
import { firstFight } from '../../bosses/firstBoss';

const vitalist = HEALER_CLASSES.find((profile) => profile.id === 'vitalist')!;

/** The first fight's party, with the healer paying as a Vitalist. */
function fight() {
  const units = firstFight.units.map((unit) =>
    unit.id === firstFight.healerId ? { ...unit, resources: vitalist.resources } : unit,
  );
  const made = spellFight(vitalist.abilities, { units });
  made.run(200);
  const hurt = (id: string, health: number) => {
    made.unit(id).health = health;
  };
  const strain = () => made.unit('healer').resources.strain!.amount;
  return { ...made, hurt, strain };
}

describe('vitalist', () => {
  it('strikes the boss without choosing it, easing strain', () => {
    const { run, cast, unit, strain } = fight();
    cast('bloodbond');
    run(1500);
    const before = strain();
    const boss = unit('boss').health;
    cast('strike', 'tank');
    expect(unit('boss').health).toBeLessThan(boss);
    expect(strain()).toBe(before - 60);
  });

  it('heals the healer with each strike', () => {
    const { cast, unit, hurt } = fight();
    hurt('healer', 300);
    cast('strike', 'boss');
    expect(unit('healer').health).toBe(360);
  });

  it('bonds the target and one other for strain', () => {
    const { cast, unit, strain } = fight();
    cast('bloodbond');
    const bonded = PARTY.filter((id) => unit(id).effects.some(({ id }) => id === 'bloodbond'));
    expect(bonded).toHaveLength(2);
    expect(bonded).toContain('tank');
    expect(strain()).toBe(225);
  });

  it('sacrifices for strain, on themselves too', () => {
    const { run, cast, unit, hurt, strain } = fight();
    hurt('healer', 500);
    cast('sacrifice', 'healer');
    expect([unit('healer').health, strain()]).toEqual([600, 120]);
    run(1500);

    hurt('tank', 400);
    cast('sacrifice', 'tank');
    expect(unit('tank').health).toBe(700);
  });

  it.each([
    [500, 250],
    [150, 50],
    [60, 0],
  ])('cuts %i strain to %i: half, but at least 100', (before, after) => {
    const { unit, cast, strain } = fight();
    unit('healer').resources.strain!.amount = before;
    cast('revitalise');
    expect(strain()).toBe(after);
  });

  it('equalises the whole party for strain, and no more', () => {
    const { cast, unit, hurt, strain } = fight();
    PARTY.forEach((id) => hurt(id, unit(id).maxHealth / 2));
    hurt('tank', 100);
    cast('equalise');

    const shares = PARTY.map((id) => Math.round((unit(id).health / unit(id).maxHealth) * 100));
    expect(new Set(shares).size).toBe(1);
    expect(PARTY.flatMap((id) => unit(id).effects)).toEqual([]);
    expect(strain()).toBe(225);
  });

  it('surges each heal over time once, leaving it running', () => {
    const { run, cast, unit, hurt, refusals } = fight();
    cast('bloodrush');
    expect(refusals()).toEqual(['noHealingOverTime']);

    cast('bloodbond');
    run(1500);
    PARTY.forEach((id) => hurt(id, 100));
    const bonded = () => PARTY.map((id) => unit(id).effects.map((effect) => effect.expiresAt));
    const before = bonded();
    cast('bloodrush');

    expect(unit('tank').health).toBe(200);
    expect(PARTY.map((id) => unit(id).health)).toEqual(
      before.map((held) => 100 + held.length * 100),
    );
    expect(bonded()).toEqual(before);
  });

  it('says Bloodrush reaches as many as the party holds', () => {
    const party = firstFight.units.filter((unit) => unit.team === 'party');
    const bloodrush = vitalist.abilities.find((ability) => ability.id === 'bloodrush')!;
    expect(bloodrush.description).toContain(`up to ${party.length} allies`);
  });
});
