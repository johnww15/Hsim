import { useCallback, useLayoutEffect, useRef } from 'react';

/**
 * One function for the life of the component, which always runs the latest version. A new
 * function on every frame would make a memoised child redraw. Not for use while drawing.
 */
export function useStableCallback<A extends unknown[]>(callback: (...args: A) => void) {
  const latest = useRef(callback);
  useLayoutEffect(() => {
    latest.current = callback;
  });
  return useCallback((...args: A) => latest.current(...args), []);
}
