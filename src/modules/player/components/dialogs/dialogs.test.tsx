// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { firstFight } from '../../../encounters';
import { click, openSetting, setup, tankFrame } from '../testScreen';

describe('dialogs', () => {
  it('pauses and explains the abilities in the tutorial', () => {
    const { runFor } = setup();
    fireEvent.click(tankFrame());

    click('Pause (P)');
    openSetting('Tutorial');
    const dialog = screen.getByRole('dialog', { name: 'How to play' });
    for (const ability of firstFight.abilities) {
      expect(dialog).toHaveTextContent(ability.description!);
    }
    fireEvent.keyDown(window, { code: 'KeyP' });
    fireEvent.keyDown(window, { code: 'Digit3' });
    runFor(100);
    fireEvent.click(screen.getByRole('button', { name: 'Got it' }));

    expect(screen.getByRole('dialog', { name: 'Paused' })).toBeInTheDocument();
    click('Resume');
    expect(
      screen.getByRole('button', { name: 'Instant Heal, key 3, 40 mana' }),
    ).toBeInTheDocument();
  });

  it('leaves a switched-off attack out of the round', () => {
    const { runFor } = setup();
    const timeline = () => screen.getByRole('complementary', { name: 'Timeline' });
    click('Pause (P)');
    openSetting('Mechanics');
    // Locked during a round.
    expect(screen.getByRole('checkbox', { name: 'Crush' })).toBeDisabled();
    click('Done');

    click('Quit to setup');
    openSetting('Mechanics');
    fireEvent.click(screen.getByRole('checkbox', { name: 'Crush' }));
    click('Done');
    click('Start');
    runFor(100);

    expect(timeline()).not.toHaveTextContent('Crush');
    expect(timeline()).toHaveTextContent('Ambush');
  });
});

describe('menus', () => {
  it('pauses into a menu, and resumes or quits from it', () => {
    const { runFor } = setup();
    fireEvent.keyDown(window, { code: 'KeyP' });
    expect(screen.getByRole('dialog', { name: 'Paused' })).toBeInTheDocument();

    fireEvent.keyDown(window, { code: 'KeyP' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    runFor(3000);
    click('Pause (P)');
    click('Quit to setup');

    expect(screen.getByRole('button', { name: 'Start' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Keep your party alive' })).toBeInTheDocument();
  });

  it('keeps the end menu up until something is chosen', () => {
    const { runFor } = setup();
    runFor(30_000);
    const menu = () => screen.getByRole('alertdialog', { name: 'Defeat' });
    fireEvent.keyDown(menu(), { key: 'Escape' });
    expect(menu()).toBeInTheDocument();

    click('Change setup');

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Settings' })).toBeInTheDocument();
  });
});
