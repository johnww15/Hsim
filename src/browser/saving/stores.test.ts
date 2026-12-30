// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { firstFight } from '../../content';
import { type Attempt } from '../../rules/fight';
import { createBrowserAttemptStore } from './attemptStore';
import { assignSlot, createBrowserBarStore, defaultBar, restoreBar } from './barStore';

const ids = ['heal', 'shield'];

describe('action bar', () => {
  it('changes only the slot picked, so an ability can be on two', () => {
    expect(assignSlot(defaultBar(ids), 0, 'shield').slice(0, 3)).toEqual([
      'shield',
      'shield',
      null,
    ]);
  });

  it('drops abilities the game no longer has, and never restores an empty bar', () => {
    expect(restoreBar([null, 'gone', 'heal'], ids).slice(0, 3)).toEqual([null, null, 'heal']);
    expect(restoreBar(['gone'], ids)).toEqual(defaultBar(ids));
  });

  it('falls back when storage is blocked or holds nonsense', () => {
    const blocked = createBrowserBarStore(() => {
      throw new Error('blocked');
    })('baseHealer');
    expect(blocked.load()).toBeNull();
    const garbled = createBrowserBarStore(() => ({ getItem: () => '{' }) as unknown as Storage)(
      'baseHealer',
    );
    expect(garbled.load()).toBeNull();
  });
});

const attempt: Attempt = {
  version: 11,
  seed: 1,
  encounter: firstFight,
  actions: [{ time: 100, action: { type: 'cast', abilityId: 'heal', targetId: 'tank' } }],
  refused: [],
};

const attemptStore = () => createBrowserAttemptStore(() => window.localStorage);

describe('browser attempt store', () => {
  it('returns what was saved', () => {
    attemptStore().save(attempt);

    expect(attemptStore().load()).toEqual(attempt);
  });

  it.each(['not json', '{"version":99}'])('ignores unreadable data: %s', (text) => {
    window.localStorage.setItem('healing-simulator:last-attempt', text);

    expect(attemptStore().load()).toBeNull();
  });

  it('copes with storage being blocked', () => {
    const blocked = createBrowserAttemptStore(() => {
      throw new Error('blocked');
    });

    expect(blocked.load()).toBeNull();
  });
});
