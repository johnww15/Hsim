import { useState } from 'react';

/**
 * A mark for the `data-changed` attribute, which plays a soft effect each time the value changes.
 * Nothing until the first change. It alternates, as an animation only starts again under a new name.
 */
export function useChangeMark(value: string): 'a' | 'b' | undefined {
  const [state, setState] = useState<{ value: string; mark?: 'a' | 'b' }>({ value });
  if (state.value !== value) {
    setState({ value, mark: state.mark === 'a' ? 'b' : 'a' });
  }
  return state.mark;
}
