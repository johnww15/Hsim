// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createFightController } from '../../controller/fightController';
import { FightScreen } from '../fight/FightScreen';
import { click, noPools, openSetting, tankFrame } from '../testScreen';

function chooseChronomender() {
  const controller = createFightController(noPools, undefined, () => 1);
  render(<FightScreen controller={controller} />);
  openSetting(/^Class/);
  fireEvent.click(screen.getByRole('menuitemradio', { name: 'Chronomender' }));
  const runFor = (ms: number) =>
    act(() => {
      for (let passed = 0; passed < ms; passed += 100) {
        controller.frame(100);
      }
    });
  return { controller, runFor };
}

const slot = (name: RegExp) => screen.queryByRole('button', { name });

describe('healer classes', () => {
  it('fills the bar with the chosen class, and brings the other bar back', () => {
    chooseChronomender();
    expect(slot(/^Quicken, key 1,/)).toBeInTheDocument();
    expect(slot(/^Heal, key 1,/)).not.toBeInTheDocument();

    openSetting(/^Class/);
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Base Healer' }));
    expect(slot(/^Heal, key 1,/)).toBeInTheDocument();
  });

  it('will not collapse an ally with no healing on them', () => {
    const { runFor } = chooseChronomender();
    click('Start');
    fireEvent.click(tankFrame());
    fireEvent.keyDown(window, { code: 'Digit5' });
    runFor(100);

    expect(screen.getByRole('status')).toHaveTextContent('No healing over time to use');
    expect(screen.getByRole('meter', { name: 'Mana' })).toHaveAttribute('aria-valuenow', '800');
  });

  it('keeps the class a fight was played with for its replay', () => {
    const { controller, runFor } = chooseChronomender();
    click('Start');
    runFor(60_000);
    act(() => controller.toSetup());
    act(() => controller.setClass('baseHealer'));

    act(() => controller.watchReplay());
    expect(slot(/^Quicken, key 1,/)).toBeInTheDocument();
  });

  it('keeps each heal in its own place on a frame', () => {
    const { runFor } = chooseChronomender();
    click('Start');
    fireEvent.click(tankFrame());
    const places = () =>
      [...tankFrame().querySelector('.party-buffs')!.children].map(
        (place) => place.getAttribute('aria-label')?.split(' ')[0] ?? '',
      );

    // Tempo first, then Quicken, which still sits to its left.
    fireEvent.keyDown(window, { code: 'Digit3' });
    runFor(1600);
    expect(places()).toEqual(['', '', 'Tempo', '']);
    fireEvent.keyDown(window, { code: 'Digit1' });
    runFor(1600);
    expect(places()).toEqual(['Quicken', '', 'Tempo', '']);

    // What Collapse leaves has no place of its own, so follows the four.
    fireEvent.keyDown(window, { code: 'Digit5' });
    runFor(100);
    expect(places()).toEqual(['', '', '', '', 'Collapse']);
  });
});
