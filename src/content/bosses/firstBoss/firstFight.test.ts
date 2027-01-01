import { describe, expect, it } from 'vitest';
import {
  fraction,
  has,
  missing,
  play,
  worstFirst,
  type Player,
} from '../../../rules/fight/testing/scriptedPlayer';
import { firstFight } from '.';

/** Whether a pool will ask for a step soon, which would cut a channel short. */
const poolDue = (now: number, withinMs: number) =>
  firstFight.mechanics.some(({ pool, firstMs, everyMs }) => {
    if (!pool) {
      return false;
    }
    const next = firstMs + Math.max(0, Math.ceil((now - firstMs) / everyMs)) * everyMs;
    return next - pool.warnMs < now + withinMs;
  });

/** Uses every ability for its purpose, and knows when the heavy tank blow comes. */
const wholeKit: Player = (group, simulation) => {
  const healer = simulation.state.units.healer!;
  const tank = simulation.state.units.tank!;
  const crush = firstFight.mechanics.find((entry) => entry.id === 'crush')!;
  const sinceFirst = simulation.now - crush.firstMs;
  const crushIn =
    sinceFirst <= 0 ? -sinceFirst : (crush.everyMs - (sinceFirst % crush.everyMs)) % crush.everyMs;
  const worst = worstFirst(group)[0]!;
  const radianceReady = (healer.cooldowns.radiance ?? 0) <= simulation.now;
  if (
    radianceReady &&
    !poolDue(simulation.now, 6000) &&
    group.filter((unit) => missing(unit) >= 1500).length >= 4
  ) {
    return [['radiance', healer.id]];
  }

  if (fraction(worst) < 0.35) {
    const mendReady = (healer.cooldowns.mend ?? 0) <= simulation.now;
    return [[mendReady ? 'mend' : 'quickHeal', worst.id]];
  }
  if (crushIn <= 2000 && !has(tank, 'shield')) {
    return [['shield', tank.id]];
  }
  if (group.filter((unit) => missing(unit) >= 1200).length >= 4) {
    return [['groupHeal', healer.id]];
  }
  const soothe = group.find(
    (unit) => (unit === tank || has(unit, 'venom')) && !has(unit, 'soothe') && missing(unit) > 1000,
  );
  if (soothe) {
    return [['soothe', soothe.id]];
  }
  return missing(worst) >= 2600 ? [['heal', worst.id]] : [];
};

describe('first fight', () => {
  it('is lost quickly without healing', () => {
    const simulation = play(firstFight);

    expect(simulation.status).toBe('failed');
    expect(simulation.now).toBeLessThan(25_000);
  });

  // Surprises differ with the seed, so no run of luck may make it unwinnable.
  it('can be won by using the whole kit, whatever the surprises', () => {
    const lost = Array.from({ length: 50 }, (_, seed) => seed).filter(
      (seed) => play(firstFight, wholeKit, seed).status !== 'completed',
    );

    expect(lost).toEqual([]);
  });
});
