import { useCallback, useMemo, useState } from 'react';
import type { Bindings, BindingStore } from './bindings';
import type { Chord } from './chord';

/**
 * The player's keys over the defaults, saved as they change. What it returns only changes when
 * a key does, so long as the same defaults are passed each time.
 */
export function useBindings(defaults: Bindings, store: BindingStore) {
  const [changes, setChanges] = useState(() => store.load() ?? {});
  const update = useCallback(
    (next: Bindings) => {
      setChanges(next);
      store.save(next);
    },
    [store],
  );
  const bindings: Bindings = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(defaults).map(([action, chord]) => [action, changes[action] ?? chord]),
      ),
    [defaults, changes],
  );
  const rebind = useCallback(
    (action: string, chord: Chord) => update({ ...changes, [action]: chord }),
    [changes, update],
  );
  const reset = useCallback(() => update({}), [update]);

  return { bindings, rebind, reset };
}
