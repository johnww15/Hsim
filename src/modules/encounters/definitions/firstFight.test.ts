import { describe, expect, it } from 'vitest';
import type { CombatState } from '../../combat';
import type { Unit } from '../../entities';
import { Simulation } from '../../simulation';
import { createEncounterRules, type FightAction } from '../behaviours/encounterRules';
import { firstFight } from './firstFight';

const missing = (unit: Unit) => unit.maxHealth - unit.health;
const fraction = (unit: Unit) => unit.health / unit.maxHealth;
const has = (unit: Unit, effectId: string) => unit.effects.some((effect) => effect.id === effectId);

type Choice = [abilityId: string, targetId: string] | null;
type Fight = Simulation<CombatState, FightAction>;
type Player = (party: Unit[], simulation: Fight) => Choice;

/** Lets an automated player act whenever the healer is free. */
function play(choose: Player) {
  const simulation = new Simulation(createEncounterRules(firstFight), 1);
  simulation.start();
  while (simulation.status === 'running') {
    const units = Object.values(simulation.state.units);
    const healer = simulation.state.units.healer!;
    const party = units.filter((unit) => unit.team === 'party' && unit.health > 0);
    const free = !healer.casting && simulation.now >= healer.gcdEndsAt;
    const choice = free ? choose(party, simulation) : null;
    if (choice) {
      const [abilityId, targetId] = choice;
      simulation.dispatch({ type: 'cast', abilityId, targetId });
    }
    simulation.advance(100);
  }
  return simulation;
}

const mostHurt = (party: Unit[]) => [...party].sort((a, b) => fraction(a) - fraction(b))[0]!;

const idle: Player = () => null;

const onlyHeal: Player = (party) => {
  const target = mostHurt(party);
  return missing(target) >= 200 ? ['heal', target.id] : null;
};

/** Uses every ability for its purpose, and knows when the heavy tank blow comes. */
const wholeKit: Player = (party, simulation) => {
  const healer = simulation.state.units.healer!;
  const tank = simulation.state.units.tank!;
  const crush = firstFight.script!.find((entry) => entry.id === 'crush')!;
  const sinceFirst = simulation.now - crush.firstMs;
  const crushIn =
    sinceFirst <= 0 ? -sinceFirst : (crush.everyMs - (sinceFirst % crush.everyMs)) % crush.everyMs;
  const worst = mostHurt(party);

  if (fraction(worst) < 0.35) {
    const mendReady = (healer.cooldowns.mend ?? 0) <= simulation.now;
    return [mendReady ? 'mend' : 'quickHeal', worst.id];
  }
  if (crushIn <= 2000 && !has(tank, 'shield')) return ['shield', tank.id];
  if (party.filter((unit) => missing(unit) >= 120).length >= 4) return ['groupHeal', healer.id];
  const soothe = party.find(
    (unit) => (unit === tank || has(unit, 'venom')) && !has(unit, 'soothe') && missing(unit) > 100,
  );
  if (soothe) return ['soothe', soothe.id];
  return missing(worst) >= 240 ? ['heal', worst.id] : null;
};

describe('first fight', () => {
  it('is lost quickly without healing', () => {
    const simulation = play(idle);

    expect(simulation.status).toBe('failed');
    expect(simulation.now).toBeLessThan(25_000);
  });

  it('cannot be won with the basic heal alone', () => {
    expect(play(onlyHeal).status).toBe('failed');
  });

  it('can be won by using the whole kit', () => {
    expect(play(wholeKit).status).toBe('completed');
  });
});
