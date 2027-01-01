import { describe, expect, it } from 'vitest';
import {
  has,
  missing,
  play,
  fraction,
  worstFirst,
  type Choice,
  type Player,
} from '../../../rules/fight/testing/scriptedPlayer';
import { bellkeeperFight } from '.';

/** What anyone would do with the health in front of them. */
const react: Player = (group, simulation) => {
  const healer = simulation.state.units.healer!;
  const [worst] = worstFirst(group);
  const choices: Choice[] = [];
  const branded = group.find((unit) => has(unit, 'burningMark'));
  if (branded) {
    choices.push(['cleanse', branded.id]);
  }
  if (group.filter((unit) => missing(unit) >= 2500).length >= 4) {
    choices.push(['radiance', healer.id]);
  }
  if (fraction(worst!) < 0.3) {
    choices.push(['mend', worst!.id], ['quickHeal', worst!.id]);
  }
  if (group.filter((unit) => missing(unit) >= 2000).length >= 3) {
    choices.push(['groupHeal', healer.id]);
  }
  if (missing(worst!) >= 3000) {
    choices.push(['heal', worst!.id]);
  }
  if (missing(worst!) >= 2000) {
    const bare = worstFirst(group).find((unit) => !has(unit, 'soothe'));
    choices.push(['soothe', (bare ?? worst!).id], ['heal', worst!.id]);
  }
  return choices;
};

/** The same, but knowing when the Great Toll and the Hammer Blow come. */
const prepare: Player = (group, simulation) => {
  const healer = simulation.state.units.healer!;
  const tank = simulation.state.units.tank!;
  const until = (atMs: number) => (atMs - (simulation.now % 60_000) + 60_000) % 60_000;
  const toll = until(10_000);
  const choices: Choice[] = [];
  if (until(42_000) < 6000 && !has(tank, 'shield')) {
    choices.push(['shield', tank.id]);
  }
  if (toll < 3200 && toll > 1500) {
    choices.push(['groupHeal', healer.id]);
  }
  if (toll < 7000) {
    const [worst] = worstFirst(group);
    if (!has(worst!, 'shield')) {
      choices.push(['shield', 'mage']);
    }
    const bare = worstFirst(group).find((unit) => !has(unit, 'soothe'));
    if (toll < 6000 && bare) {
      choices.push(['soothe', bare.id]);
    }
  }
  return [...choices, ...react(group, simulation)];
};

const attempts = (choose: Player) =>
  Array.from({ length: 20 }, (_, seed) => play(bellkeeperFight, choose, seed));

describe('the Bellkeeper', () => {
  it('is lost at the follow-up without healing', () => {
    const simulation = play(bellkeeperFight);

    expect(simulation.status).toBe('failed');
    expect(simulation.now).toBe(12_500);
  });

  it('cannot be won by healing only what has already happened', () => {
    const won = attempts(react).filter((simulation) => simulation.status === 'completed');

    expect(won).toEqual([]);
  });

  it('can be won by preparing for the tolls, wherever the pools land', () => {
    const lost = attempts(prepare).filter((simulation) => simulation.status !== 'completed');

    expect(lost).toEqual([]);
  });
});
