import { describe, expect, it } from 'vitest';
import { HEALER_CLASSES } from '@/content';
import { GROUP, spellFight } from '@/rules/fight/testing/testSpellFight';
import { firstFight } from '@/content/bosses/firstBoss';

const vitalist = HEALER_CLASSES.find((profile) => profile.id === 'vitalist')!;

/** The first fight's group, with the healer paying as a Vitalist. */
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
    expect(strain()).toBe(before - 600);
  });

  it('heals the healer with each strike', () => {
    const { cast, unit, hurt } = fight();
    hurt('healer', 3000);
    cast('strike', 'boss');
    expect(unit('healer').health).toBe(3600);
  });

  it('bonds the target and one other for strain', () => {
    const { cast, unit, strain } = fight();
    cast('bloodbond');
    const bonded = GROUP.filter((id) => unit(id).effects.some(({ id }) => id === 'bloodbond'));
    expect(bonded).toHaveLength(2);
    expect(bonded).toContain('tank');
    expect(strain()).toBe(2250);
  });

  it('sacrifices for strain, on themselves too', () => {
    const { run, cast, unit, hurt, strain } = fight();
    hurt('healer', 5000);
    cast('sacrifice', 'healer');
    expect([unit('healer').health, strain()]).toEqual([6000, 1200]);
    run(1500);

    hurt('tank', 4000);
    cast('sacrifice', 'tank');
    expect(unit('tank').health).toBe(7000);
  });

  it.each([
    [5000, 2500],
    [1500, 500],
    [600, 0],
  ])('cuts %i strain to %i: half, but at least 1000', (before, after) => {
    const { unit, cast, strain } = fight();
    unit('healer').resources.strain!.amount = before;
    cast('revitalise');
    expect(strain()).toBe(after);
  });

  it('equalises the whole group for strain, and no more', () => {
    const { cast, unit, hurt, strain } = fight();
    GROUP.forEach((id) => hurt(id, unit(id).maxHealth / 2));
    hurt('tank', 1000);
    cast('equalise');

    const shares = GROUP.map((id) => Math.round((unit(id).health / unit(id).maxHealth) * 100));
    expect(new Set(shares).size).toBe(1);
    expect(GROUP.flatMap((id) => unit(id).effects)).toEqual([]);
    expect(strain()).toBe(2250);
  });

  it('surges each heal over time once, leaving it running', () => {
    const { run, cast, unit, hurt, refusals } = fight();
    cast('bloodrush');
    expect(refusals()).toEqual(['noHealingOverTime']);

    cast('bloodbond');
    run(1500);
    GROUP.forEach((id) => hurt(id, 1000));
    const bonded = () => GROUP.map((id) => unit(id).effects.map((effect) => effect.expiresAt));
    const before = bonded();
    cast('bloodrush');

    expect(unit('tank').health).toBe(2000);
    expect(GROUP.map((id) => unit(id).health)).toEqual(
      before.map((held) => 1000 + held.length * 1000),
    );
    expect(bonded()).toEqual(before);
  });
});
