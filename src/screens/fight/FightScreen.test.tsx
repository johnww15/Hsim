// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createFightController } from '../controller/fightController';
import { click, noPools, setup, tankFrame } from '../testing/testScreen';
import { FightScreen } from './FightScreen';

describe('FightScreen', () => {
  it('heals the clicked tank with the key', () => {
    const { runFor, meter } = setup();
    runFor(3000);
    fireEvent.click(tankFrame());
    fireEvent.keyDown(window, { code: 'Digit1' });
    expect(screen.getByRole('meter', { name: 'Cast' })).toBeInTheDocument();

    runFor(2500);

    expect(meter('Mana')).toBeLessThan(800);
    expect(meter('Tank health')).toBeGreaterThan(5500);
  });

  it('casts from the button too', () => {
    setup();
    fireEvent.click(tankFrame());
    fireEvent.click(screen.getByRole('button', { name: /^Heal, key 1/ }));

    expect(screen.getByRole('meter', { name: 'Cast' })).toBeInTheDocument();
  });

  it('clears the cast bar when the fight ends mid-cast', () => {
    const { runFor } = setup();
    runFor(18_000);
    fireEvent.click(tankFrame());
    fireEvent.keyDown(window, { code: 'Digit1' });
    expect(screen.getByRole('meter', { name: 'Cast' })).toBeInTheDocument();

    runFor(2000);

    expect(screen.getByRole('heading', { name: 'Defeat' })).toBeInTheDocument();
    expect(screen.queryByRole('meter', { name: 'Cast' })).not.toBeInTheDocument();
  });

  it('asks for a target when none is selected', () => {
    setup();
    fireEvent.keyDown(window, { code: 'Digit1' });

    expect(screen.getByRole('status')).toHaveTextContent('Select a target');
  });

  it('replays a finished attempt', () => {
    const { runFor } = setup();
    expect(screen.queryByRole('button', { name: 'Watch replay' })).not.toBeInTheDocument();
    fireEvent.click(tankFrame());
    fireEvent.keyDown(window, { code: 'Digit1' });
    // The boss is shown only during a fight, so the two are compared part way.
    const bossHealth = () =>
      screen.getByRole('meter', { name: 'The Warden health' }).getAttribute('aria-valuenow');
    runFor(15_000);
    const before = bossHealth();
    runFor(15_000);

    fireEvent.click(screen.getByRole('button', { name: 'Watch replay' }));
    expect(screen.getByText('Replay of your last attempt')).toBeInTheDocument();
    runFor(15_000);
    expect(bossHealth()).toBe(before);
    runFor(15_000);

    expect(screen.getByRole('heading', { name: 'Defeat' })).toBeInTheDocument();
  });

  it('shows the casts of a replay, and can leave it for the result it came from', () => {
    const { runFor } = setup();
    fireEvent.click(tankFrame());
    fireEvent.keyDown(window, { code: 'Digit1' });
    runFor(30_000);
    click('Watch replay');

    expect(screen.getByRole('listitem', { name: '0.0s Heal on Tank' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /key 1,/ })).not.toBeInTheDocument();

    // Pausing puts no menu over the timeline.
    click('Pause (Space)');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    click('End replay');

    expect(screen.getByRole('heading', { name: 'Defeat' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Watch replay' })).toBeInTheDocument();
  });

  it('tints the boss bars once the boss enrages', () => {
    const { runFor } = setup({ ...noPools, enrage: { afterMs: 2000, damageMultiplier: 3 } });
    const tinted = () => document.querySelector('.boss-bars-enraged');
    runFor(1000);
    expect(tinted()).toBeNull();

    runFor(1500);
    expect(tinted()).toContainElement(screen.getByRole('meter', { name: 'The Warden health' }));
  });

  it('shows defeat when the tank dies and can restart', () => {
    const { runFor, meter } = setup();
    runFor(21_000);
    expect(screen.getByRole('heading', { name: 'Defeat' })).toBeInTheDocument();
    expect(screen.getByText('The tank died')).toBeInTheDocument();
    expect(screen.queryByRole('meter', { name: 'The Warden health' })).not.toBeInTheDocument();
    expect(screen.queryByRole('meter', { name: 'Mana' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /^\d+s$/ })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(screen.getByText('Enrage in 75s')).toBeInTheDocument();

    expect(meter('Tank health')).toBe(10_000);
  });

  it('holds the end of a fight for a moment before its result', () => {
    vi.useFakeTimers();
    const controller = createFightController(noPools, undefined, () => 1);
    render(
      <FightScreen
        controller={controller}
        endHoldMs={500}
      />,
    );
    click('Start');
    act(() => {
      for (let passed = 0; passed < 30_000; passed += 100) {
        controller.frame(100);
      }
    });
    expect(screen.queryByRole('heading', { name: 'Defeat' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Pause/ })).toBeDisabled();

    act(() => vi.advanceTimersByTime(500));
    expect(screen.getByRole('heading', { name: 'Defeat' })).toBeInTheDocument();
    vi.useRealTimers();
  });
});
