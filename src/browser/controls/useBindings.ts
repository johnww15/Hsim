import { useState } from 'react';
import type { Bindings, BindingStore } from './bindings';
import type { Chord } from './chord';

/** The player's keys over the defaults, saved as they change. */
export function useBindings(defaults: Bindings, store: BindingStore) {
  const [changes, setChanges] = useState(() => store.load() ?? {});
  const update = (next: Bindings) => {
    setChanges(next);
    store.save(next);
  };
  const bindings: Bindings = Object.fromEntries(
    Object.entries(defaults).map(([action, chord]) => [action, changes[action] ?? chord]),
  );

  return {
    bindings,
    rebind: (action: string, chord: Chord) => update({ ...changes, [action]: chord }),
    reset: () => update({}),
  };
}
