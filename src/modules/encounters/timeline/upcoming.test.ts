import { describe, expect, it } from 'vitest';
import { firstFight } from '../definitions/firstFight';
import { upcomingEvents } from './upcoming';

const at = (now: number) => upcomingEvents(firstFight, now, 20_000).map((e) => [e.name, e.at]);

describe('upcoming events', () => {
  it('lists attacks within the window in order, then enrage', () => {
    expect(at(0)).toEqual([
      ['Crush', 8000],
      ['Ambush', 11_000],
      ['Shockwave', 15_000],
      ['Crush', 20_000],
      ['Enrage', 75_000],
    ]);
  });

  it('drops an attack the moment it happens', () => {
    expect(at(8000)[0]).toEqual(['Ambush', 11_000]);
  });

  it('never warns of a hidden attack', () => {
    for (let now = 0; now < 75_000; now += 1000) {
      expect(at(now).map(([name]) => name)).not.toContain('Venom');
    }
  });
});
