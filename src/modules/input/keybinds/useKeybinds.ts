import { useEffect, useRef } from 'react';
import { chordOf, type Chord } from './chord';

/**
 * Calls the handler bound to a key or key combination. Held keys are ignored,
 * and unbound ones are left to the browser.
 */
export function useKeybinds(handlers: ReadonlyMap<Chord, () => void>): void {
  // The handlers change with every frame, but the listener need not.
  const latest = useRef(handlers);
  useEffect(() => {
    latest.current = handlers;
  });

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.repeat) {
        return;
      }
      const chord = chordOf(event);
      const handler = chord ? latest.current.get(chord) : undefined;
      if (!handler) {
        return;
      }
      event.preventDefault();
      handler();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}
