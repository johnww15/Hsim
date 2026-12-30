/**
 * A key with the modifiers held, such as "Shift+Digit1". Keys are named by
 * their place on the keyboard, so Shift does not turn "1" into "!".
 */
export type Chord = string;

type KeyPress = Pick<KeyboardEvent, 'code' | 'ctrlKey' | 'altKey' | 'shiftKey' | 'metaKey'>;

const MODIFIER_KEY = /^(Control|Shift|Alt|Meta|OS)/;
// Escape and Tab are needed to leave dialogs and move around, Enter presses buttons.
const KEPT_FOR_NAVIGATION = ['Escape', 'Tab', 'Enter', 'NumpadEnter'];
// The browser acts on these before the page can stop it.
const KEPT_BY_BROWSER = /^Ctrl\+(Shift\+)?Key[NTW]$/;

/** Null while only modifiers are held, or with the Windows or Command key. */
export function chordOf(press: KeyPress): Chord | null {
  if (!press.code || press.metaKey || MODIFIER_KEY.test(press.code)) {
    return null;
  }
  const modifiers = [press.ctrlKey && 'Ctrl', press.altKey && 'Alt', press.shiftKey && 'Shift'];
  // The number pad counts as the number row.
  const code = press.code.replace(/^Numpad(?=\d$)/, 'Digit');
  return [...modifiers.filter(Boolean), code].join('+');
}

export function canBind(chord: Chord): boolean {
  return !KEPT_FOR_NAVIGATION.includes(chord.split('+').at(-1)!) && !KEPT_BY_BROWSER.test(chord);
}

/** How a chord is shown, such as "Shift+1". */
export function chordLabel(chord: Chord): string {
  return chord
    .replace(/(Key|Digit)(?=\w$)/, '')
    .replace(/Minus$/, '-')
    .replace(/Equal$/, '=');
}
