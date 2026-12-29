// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { firstFight, type Attempt } from '../../encounters';
import { createBrowserAttemptStore } from './attemptStore';

const attempt: Attempt = {
  version: 7,
  seed: 1,
  encounter: firstFight,
  actions: [{ time: 100, action: { type: 'cast', abilityId: 'heal', targetId: 'tank' } }],
  refused: [],
};

const store = () => createBrowserAttemptStore(() => window.localStorage);

describe('browser attempt store', () => {
  it('returns what was saved', () => {
    store().save(attempt);

    expect(store().load()).toEqual(attempt);
  });

  it.each(['not json', '{"version":99}'])('ignores unreadable data: %s', (text) => {
    window.localStorage.setItem('healing-simulator:last-attempt', text);

    expect(store().load()).toBeNull();
  });

  it('copes with storage being blocked', () => {
    const blocked = createBrowserAttemptStore(() => {
      throw new Error('blocked');
    });

    expect(blocked.load()).toBeNull();
  });
});
