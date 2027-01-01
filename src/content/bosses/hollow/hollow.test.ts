import { describe, expect, it } from 'vitest';
import { play } from '@/rules/fight/testing/scriptedPlayer';
import { hollowFight } from '.';

describe('The Hollow', () => {
  it('cannot be beaten by doing nothing', () => {
    expect(play(hollowFight).status).toBe('failed');
  });
});
