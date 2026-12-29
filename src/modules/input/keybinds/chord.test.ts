import { describe, expect, it } from 'vitest';
import { canBind, chordLabel, chordOf } from './chord';

const press = (code: string, held: Partial<KeyboardEvent> = {}) =>
  chordOf({ code, ctrlKey: false, altKey: false, shiftKey: false, metaKey: false, ...held });

describe('chords', () => {
  it('names the key with its modifiers in a fixed order', () => {
    expect(press('Digit1', { shiftKey: true, ctrlKey: true, altKey: true })).toBe(
      'Ctrl+Alt+Shift+Digit1',
    );
    expect(press('Numpad3')).toBe('Digit3');
    expect(press('ShiftLeft', { shiftKey: true })).toBeNull();
  });

  it('shows letters and digits plainly', () => {
    expect(chordLabel('Shift+Digit1')).toBe('Shift+1');
    expect(chordLabel('KeyP')).toBe('P');
    expect(chordLabel('F1')).toBe('F1');
    expect([chordLabel('Minus'), chordLabel('Shift+Equal')]).toEqual(['-', 'Shift+=']);
  });

  it('refuses keys needed by dialogs or taken by the browser', () => {
    expect(['Escape', 'Shift+Tab', 'Enter', 'Ctrl+KeyW'].filter(canBind)).toEqual([]);
    expect(['KeyW', 'Ctrl+KeyQ', 'Shift+Digit1'].every(canBind)).toBe(true);
  });
});
