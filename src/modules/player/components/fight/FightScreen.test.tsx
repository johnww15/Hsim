// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { setup, tankFrame } from '../testScreen';

describe('FightScreen', () => {
  it('heals the clicked tank with the key', () => {
    const { runFor, meter } = setup();
    runFor(3000);
    fireEvent.click(tankFrame());
    fireEvent.keyDown(window, { code: 'Digit1' });
    expect(screen.getByRole('meter', { name: 'Cast' })).toBeInTheDocument();

    runFor(2500);

    expect(meter('Mana')).toBeLessThan(800);
    expect(meter('Tank health')).toBeGreaterThan(550);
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
    runFor(30_000);
    // The end menu is over the screen, so its meters are found as hidden.
    const bossHealth = () =>
      screen
        .getByRole('meter', { name: 'Boss health', hidden: true })
        .getAttribute('aria-valuenow');
    const before = bossHealth();

    fireEvent.click(screen.getByRole('button', { name: 'Watch replay' }));
    expect(screen.getByText('Replay of your last attempt')).toBeInTheDocument();
    runFor(30_000);

    expect(screen.getByRole('heading', { name: 'Defeat' })).toBeInTheDocument();
    expect(bossHealth()).toBe(before);
  });

  it('shows defeat when the tank dies and can restart', () => {
    const { runFor, meter } = setup();
    runFor(21_000);
    expect(screen.getByRole('heading', { name: 'Defeat' })).toBeInTheDocument();
    expect(screen.getByText('The tank died')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Play again' }));
    expect(screen.getByText('Enrage in 75s')).toBeInTheDocument();

    expect(meter('Tank health')).toBe(1000);
  });
});
