import { act, fireEvent, render, screen } from '@testing-library/react';
import { firstFight } from '../../encounters';
import { createFightController } from '../controller/fightController';
import { FightScreen } from './fight/FightScreen';

/** Pools need stepping out of the way, which most of these tests are not about. */
export const noPools = {
  ...firstFight,
  mechanics: firstFight.mechanics.filter((entry) => !entry.pool),
};

// Tests here do not wait (no findBy or waitFor) unless what they look for truly
// arrives later. While a test waits, a dialog's timer can hide the wrong part of
// the page, so it passes or fails with the speed of the machine.

export function setup(encounter = noPools) {
  const controller = createFightController(encounter, undefined, () => 1);
  render(<FightScreen controller={controller} />);
  fireEvent.click(screen.getByRole('button', { name: 'Start' }));
  const runFor = (ms: number) =>
    act(() => {
      for (let passed = 0; passed < ms; passed += 100) {
        controller.frame(100);
      }
    });
  const meter = (name: string) =>
    Number(screen.getByRole('meter', { name }).getAttribute('aria-valuenow'));
  return { controller, runFor, meter };
}

export const tankFrame = () => screen.getByRole('button', { name: /Tank/ });

export const click = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole('button', { name }));

/** Shows one part of the setup panel, which is there before a fight. */
export const openTab = (name: string) => fireEvent.click(screen.getByRole('tab', { name }));

export const choose = (label: string, value: string) =>
  fireEvent.change(screen.getByRole('combobox', { name: label }), { target: { value } });

/** Opens a dialog through the settings button of a paused fight. */
export function openSetting(name: string | RegExp) {
  click('Settings');
  fireEvent.click(screen.getByRole('menuitem', { name }));
}
