// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { firstFight } from '../../../encounters';
import { createMemoryBindingStore } from '../../../input';
import { createFightController } from '../../controller/fightController';
import { FightScreen } from '../fight/FightScreen';

function setup(store = createMemoryBindingStore()) {
  const controller = createFightController(firstFight, undefined, () => 1);
  const view = render(
    <FightScreen
      controller={controller}
      bindingStore={store}
    />,
  );
  return { controller, store, view };
}

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const press = (code: string, modifiers: KeyboardEventInit = {}) =>
  fireEvent.keyDown(window, { code, ...modifiers });
const casting = () => screen.queryByRole('meter', { name: 'Cast' });

function rebind(action: string, code: string, modifiers: KeyboardEventInit = {}) {
  click('Key bindings');
  click(new RegExp(`^${action}:`));
  press(code, modifiers);
  click('Done');
}

describe('key bindings', () => {
  it('moves an ability to a key with a modifier and remembers it', () => {
    const { store, view } = setup();
    rebind('Slot 1', 'KeyQ', { shiftKey: true });
    click('Start');
    click(/^Tank/);

    press('Digit1');
    press('KeyQ');
    expect(casting()).not.toBeInTheDocument();
    press('KeyQ', { shiftKey: true });
    expect(casting()).toBeInTheDocument();

    view.unmount();
    setup(store);
    expect(screen.getByRole('button', { name: /^Heal, key Shift\+Q,/ })).toBeInTheDocument();
  });

  it('flags a shared key, which the first action in the list takes', () => {
    setup();
    click('Key bindings');
    click(/^Pause or resume:/);
    press('Digit1');

    expect(screen.getAllByText('Conflict')).toHaveLength(2);
    expect(screen.getByRole('alert')).toHaveTextContent('share a key');

    click('Reset to defaults');
    expect(screen.queryByText('Conflict')).not.toBeInTheDocument();
  });

  it('keeps the old key when the change is cancelled with Escape', () => {
    setup();
    click('Key bindings');
    click('Slot 1: 1');
    press('Escape');

    expect(screen.getByRole('button', { name: 'Slot 1: 1' })).toBeInTheDocument();
  });

  it('targets yourself with F1', () => {
    setup();
    press('F1');

    expect(screen.getByRole('button', { name: /^You/ })).toHaveAttribute('aria-pressed', 'true');
  });
});
