import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { createBrowserStore } from './store';

function fakeStorage(saved: Record<string, string> = {}) {
  return {
    getItem: (key: string) => saved[key] ?? null,
    setItem: (key: string, value: string) => {
      saved[key] = value;
    },
  } as Storage;
}

const numbers = (storage: () => Storage) =>
  createBrowserStore(storage, 'numbers', z.array(z.number()), 'numbers');

describe('browser store', () => {
  it('loads what it saved', () => {
    const storage = fakeStorage();
    numbers(() => storage).save([1, 2]);

    expect(numbers(() => storage).load()).toEqual([1, 2]);
  });

  it.each([
    ['nothing saved', {} as Record<string, string>],
    ['text that is not JSON', { numbers: '{' }],
    ['the wrong shape', { numbers: '"one"' }],
  ])('loads nothing from %s', (_, saved) => {
    expect(numbers(() => fakeStorage(saved)).load()).toBeNull();
  });

  it('carries on when the browser blocks storage', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const blocked = numbers(() => {
      throw new Error('blocked');
    });

    expect(blocked.load()).toBeNull();
    expect(() => blocked.save([1])).not.toThrow();
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });
});
