import { describe, expect, it } from 'vitest';
import { BOSSES, HEALER_CLASSES } from '.';
import { ATTACK_NAME_MAX, NAME_MAX } from './names';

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
