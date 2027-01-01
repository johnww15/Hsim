import { describe, expect, it } from 'vitest';
import { BOSSES, HEALER_CLASSES } from '.';
import { ATTACK_NAME_MAX, BOSS_DESCRIPTION_MAX, NAME_MAX } from './names';

describe('class and boss names', () => {
  it('are short enough to fit beside Start', () => {
    const long = [...HEALER_CLASSES, ...BOSSES]
      .map((entry) => entry.name)
      .filter((name) => name.length > NAME_MAX);

    expect(long).toEqual([]);
  });

  it('keeps boss attack names short enough for one line', () => {
    const long = BOSSES.flatMap((boss) => boss.encounter.mechanics)
      .filter((entry) => entry.switchable)
      .map((entry) => entry.name)
      .filter((name) => name.length > ATTACK_NAME_MAX);

    expect(long).toEqual([]);
  });
});

describe('boss attack descriptions', () => {
  it('say Light, Medium or Hard, the same as the ring on the icon', () => {
    const attacks = BOSSES.flatMap((boss) => boss.encounter.mechanics).filter(
      (entry) => entry.switchable,
    );

    for (const { name, severity, description } of attacks) {
      expect(severity, name).toBeDefined();
      expect(description?.toLowerCase().split(/\W+/), name).toContain(severity);
    }
  });
});

describe('boss descriptions', () => {
  it('fit the two lines a card keeps for them', () => {
    const long = BOSSES.filter((boss) => boss.description.length > BOSS_DESCRIPTION_MAX);

    expect(long.map((boss) => boss.name)).toEqual([]);
  });
});
