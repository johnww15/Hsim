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
      // In a dialog or menu, Space presses whatever has the focus.
      const inPopup =
        event.target instanceof Element &&
        event.target.closest('[role$="dialog"], [role="menu"]') !== null;
      if (event.code === 'Space' && inPopup) {
        return;
      }
      const chord = chordOf(event);
      const handler = chord ? latest.current.get(chord) : undefined;
      if (!handler) {
        return;
      }
      event.preventDefault();
      used.add(event.code);
      handler();
    }
    // Some browsers press a focused button as Space is let go, so that is stopped too.
    const used = new Set<string>();
    function onKeyUp(event: KeyboardEvent) {
      if (used.delete(event.code)) {
        event.preventDefault();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);
}
