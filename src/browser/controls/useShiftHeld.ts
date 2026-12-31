import { useSyncExternalStore } from 'react';

let held = false;
const listeners = new Set<() => void>();

function set(next: boolean) {
  if (next !== held) {
    held = next;
    listeners.forEach((listener) => listener());
  }
}

/* Listening from the start, so Shift pressed before a tooltip opens still counts. */
for (const type of ['keydown', 'keyup', 'pointermove'] as const) {
  window.addEventListener(type, (event) => set(event.shiftKey));
}
// A key let go while the window is away is never heard of.
window.addEventListener('blur', () => set(false));

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const useShiftHeld = () => useSyncExternalStore(subscribe, () => held);
