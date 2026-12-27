import { describe, expect, it } from 'vitest';
import { LIFECYCLE_STATES, isFinished } from './lifecycle';

describe('isFinished', () => {
  it('is true only once the fight is over', () => {
    expect(LIFECYCLE_STATES.filter(isFinished)).toEqual(['completed', 'failed']);
  });
});
