import { describe, expect, it } from 'vitest';
import { firstFight } from '../../../content/bosses/firstBoss';
import { threatOf, upcomingEvents } from './upcoming';

const at = (now: number) => upcomingEvents(firstFight, now, 20_000).map((e) => [e.name, e.at]);

describe('upcoming events', () => {
  it('lists attacks within the window in order, then enrage', () => {
    expect(at(0)).toEqual([
      ['Crush', 8000],
      ['Ambush', 11_000],
      ['Shockwave', 15_000],
      ['Crush', 20_000],
      ['Inferno', 20_000],
      ['Enrage', 75_000],
    ]);
  });

  it('drops an attack the moment it happens', () => {
    expect(at(8000)[0]).toEqual(['Ambush', 11_000]);
  });

  it('shows a burst from the warning until it ends', () => {
    const inferno = (now: number) =>
      upcomingEvents(firstFight, now, 20_000).find((event) => event.name === 'Inferno');
    const first = { kind: 'burst', at: 20_000, endsAt: 28_000 };

    expect(inferno(5000)).toMatchObject(first);
    expect(inferno(27_999)).toMatchObject(first);
    // Over, so the next one is what shows.
    expect(inferno(28_000)).toMatchObject({ at: 45_000, endsAt: 53_000 });
  });

  it('leaves pools to the grid', () => {
    for (let now = 0; now < 75_000; now += 1000) {
      const names = at(now).map(([name]) => name);
      expect(names).not.toContain('Rift');
      expect(names).not.toContain('Eruption');
    }
  });

  it('never warns of a hidden attack', () => {
    for (let now = 0; now < 75_000; now += 1000) {
      expect(at(now).map(([name]) => name)).not.toContain('Venom');
    }
  });

  it('says who each attack is going to hurt', () => {
    const threats = Object.fromEntries(
      upcomingEvents(firstFight, 0, 20_000).map((event) => [event.name, event.threat]),
    );
    expect(threats).toEqual({
      Crush: 'tank',
      Ambush: 'single',
      Shockwave: 'everyone',
      Inferno: 'everyone',
      Enrage: undefined,
    });
  });

  it('tells apart an attack on a few and damage over time', () => {
    const attack = firstFight.mechanics.find((entry) => entry.id === 'shockwave')!;
    const poison = firstFight.mechanics.find((entry) => entry.id === 'venom')!;
    const threat = (entry: typeof attack) =>
      upcomingEvents({ ...firstFight, mechanics: [entry] }, 0, 20_000)[0]!.threat;

    expect(threat({ ...attack, targetIds: ['mage', 'rogue'] })).toBe('several');
    expect(threat({ ...poison, hidden: false })).toBe('overTime');
  });
});

describe('attack icons', () => {
  it('marks pools by what to do about them', () => {
    const threats = Object.fromEntries(
      firstFight.mechanics
        .filter((entry) => entry.switchable)
        .map((entry) => [entry.id, threatOf(firstFight, entry)]),
    );
    expect(threats).toEqual({
      crush: 'tank',
      shockwave: 'everyone',
      ambush: 'single',
      inferno: 'everyone',
      rift: 'soak',
      eruption: 'avoid',
      venom: 'overTime',
    });
  });
});
