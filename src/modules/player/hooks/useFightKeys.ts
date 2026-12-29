import type { Ability } from '../../abilities';
import {
  chordLabel,
  numberRowChord,
  useBindings,
  useKeybinds,
  type Bindings,
  type BindingStore,
  type Chord,
} from '../../input';

const abilityAction = (abilityId: string) => `ability:${abilityId}`;
const NOTHING: ReadonlyMap<Chord, () => void> = new Map();

interface FightKeys {
  /** Every ability on offer. Its order gives the default keys. */
  abilities: Ability[];
  store: BindingStore;
  /** Off while a dialog is open, so keys do not act behind it. */
  enabled: boolean;
  onAbility: (abilityId: string) => void;
  onTargetSelf: () => void;
  onPause: () => void;
}

/** Everything the keyboard can do in a fight, and the keys that do it. */
export function useFightKeys(keys: FightKeys) {
  const { abilities, store, enabled, onAbility, onTargetSelf, onPause } = keys;
  const actions = [
    ...abilities.map(({ id, name }) => ({ id: abilityAction(id), name })),
    { id: 'targetSelf', name: 'Target yourself' },
    { id: 'pause', name: 'Pause or resume' },
  ];
  const defaults: Bindings = {
    ...Object.fromEntries(abilities.map(({ id }, i) => [abilityAction(id), numberRowChord(i)])),
    targetSelf: 'F1',
    pause: 'KeyP',
  };
  const { bindings, rebind, reset } = useBindings(defaults, store);

  const run: Record<string, () => void> = {
    ...Object.fromEntries(abilities.map(({ id }) => [abilityAction(id), () => onAbility(id)])),
    targetSelf: onTargetSelf,
    pause: onPause,
  };
  // Reversed, so the first action listed wins a shared key.
  const handlers = new Map(
    actions.toReversed().map(({ id }) => [bindings[id]!, run[id]!] as const),
  );
  useKeybinds(enabled ? handlers : NOTHING);

  const labelOf = (action: string) => chordLabel(bindings[action]!);

  return {
    actions,
    bindings,
    rebind,
    reset,
    hotkey: (abilityId: string) => labelOf(abilityAction(abilityId)),
    pauseKey: labelOf('pause'),
    selfKey: labelOf('targetSelf'),
  };
}
