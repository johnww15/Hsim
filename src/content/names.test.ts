import { describe, expect, it } from 'vitest';
import { BOSSES, HEALER_CLASSES } from '.';
import { NAME_MAX } from './names';

describe('class and boss names', () => {
  it('are short enough to fit beside Start', () => {
    const long = [...HEALER_CLASSES, ...BOSSES]
      .map((entry) => entry.name)
      .filter((name) => name.length > NAME_MAX);

    expect(long).toEqual([]);
  });
});
