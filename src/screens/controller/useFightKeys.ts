import { DIRECTIONS, type Direction } from '@/rules/combat';
import {
  chordLabel,
  useBindings,
  useKeybinds,
  type Bindings,
  type BindingStore,
  type Chord,
} from '@/browser/controls';
import { SLOT_COUNT } from '@/browser/saving/barStore';

const NOTHING: ReadonlyMap<Chord, () => void> = new Map();
const SLOT_CHORDS = [...'1234567890'].map((digit) => `Digit${digit}`).concat('Minus', 'Equal');
const MOVES: Record<Direction, { name: string; chord: Chord }> = {
  up: { name: 'Move up', chord: 'KeyW' },
  left: { name: 'Move left', chord: 'KeyA' },
  down: { name: 'Move down', chord: 'KeyS' },
  right: { name: 'Move right', chord: 'KeyD' },
};

const slotAction = (slot: number) => `slot:${slot}`;
const moveAction = (direction: Direction) => `move:${direction}`;

const SLOTS = Array.from({ length: SLOT_COUNT }, (_, slot) => slot);
/** Every action with its usual key. Made once, so the bindings only change when a key does. */
const ACTIONS = [
  ...SLOTS.map((slot) => ({
    id: slotAction(slot),
    name: `Slot ${slot + 1}`,
    chord: SLOT_CHORDS[slot]!,
  })),
  ...DIRECTIONS.map((direction) => ({ id: moveAction(direction), ...MOVES[direction] })),
  { id: 'targetSelf', name: 'Target yourself', chord: 'F1' },
  { id: 'pause', name: 'Pause or resume', chord: 'Space' },
];
const NAMES = ACTIONS.map(({ id, name }) => ({ id, name }));
const DEFAULTS: Bindings = Object.fromEntries(ACTIONS.map(({ id, chord }) => [id, chord]));

interface FightKeys {
  store: BindingStore;
  /** Off while a dialog is open, so keys do not act behind it. */
  enabled: boolean;
  /** A fight is under way. Otherwise the pause key is left to the screen's controls. */
  pausable: boolean;
  onSlot: (slot: number) => void;
  onMove: (direction: Direction) => void;
  onTargetSelf: () => void;
  onPause: () => void;
}

/** Everything the keyboard can do in a fight, and the keys that do it. */
export function useFightKeys(keys: FightKeys) {
  const { store, enabled, pausable, onSlot, onMove, onTargetSelf, onPause } = keys;
  const { bindings, rebind, reset } = useBindings(DEFAULTS, store);
  const runs: [string, () => void][] = [
    ...SLOTS.map((slot): [string, () => void] => [slotAction(slot), () => onSlot(slot)]),
    ...DIRECTIONS.map((direction): [string, () => void] => [
      moveAction(direction),
      () => onMove(direction),
    ]),
    ['targetSelf', onTargetSelf],
    ['pause', onPause],
  ];

  // Reversed, so the first action listed wins a shared key.
  const active = runs.filter(([id]) => pausable || id !== 'pause');
  const handlers = new Map(active.toReversed().map(([id, run]) => [bindings[id]!, run] as const));
  useKeybinds(enabled ? handlers : NOTHING);

  const labelOf = (action: string) => chordLabel(bindings[action]!);

  return {
    actions: NAMES,
    bindings,
    rebind,
    reset,
    hotkey: (slot: number) => labelOf(slotAction(slot)),
    moveKeys: DIRECTIONS.map((direction) => labelOf(moveAction(direction))).join(', '),
    pauseKey: labelOf('pause'),
    selfKey: labelOf('targetSelf'),
  };
}
