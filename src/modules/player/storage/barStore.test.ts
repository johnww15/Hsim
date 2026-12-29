import { describe, expect, it } from 'vitest';
import { assignSlot, createBrowserBarStore, defaultBar, restoreBar } from './barStore';

const ids = ['heal', 'shield'];

describe('action bar', () => {
  it('trades places when an ability already on the bar is picked', () => {
    expect(assignSlot(defaultBar(ids), 0, 'shield').slice(0, 3)).toEqual(['shield', 'heal', null]);
  });

  it('drops abilities the game no longer has, and never restores an empty bar', () => {
    expect(restoreBar([null, 'gone', 'heal'], ids).slice(0, 3)).toEqual([null, null, 'heal']);
    expect(restoreBar(['gone'], ids)).toEqual(defaultBar(ids));
  });

  it('falls back when storage is blocked or holds nonsense', () => {
    const blocked = createBrowserBarStore(() => {
      throw new Error('blocked');
    });
    expect(blocked.load()).toBeNull();
    const garbled = createBrowserBarStore(() => ({ getItem: () => '{' }) as unknown as Storage);
    expect(garbled.load()).toBeNull();
  });
});
