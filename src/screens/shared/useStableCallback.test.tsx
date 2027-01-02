// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useStableCallback } from './useStableCallback';

describe('useStableCallback', () => {
  it('stays the same function and runs the latest one', () => {
    const calls: string[] = [];
    const { result, rerender } = renderHook(
      ({ target }) => useStableCallback((ability: string) => calls.push(`${ability} ${target}`)),
      { initialProps: { target: 'tank' } },
    );
    const first = result.current;

    rerender({ target: 'healer' });
    result.current('heal');

    expect(result.current).toBe(first);
    expect(calls).toEqual(['heal healer']);
  });
});
