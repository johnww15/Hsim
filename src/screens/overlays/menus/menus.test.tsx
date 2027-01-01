// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { firstFight } from '@/content';
import { createFightController } from '@/screens/controller/fightController';
import { GameScreen } from '@/screens/GameScreen';
import { click, openSetting, openTab, setup, tankFrame } from '@/screens/testing/testScreen';

describe('dialogs', () => {
  it('pauses for the tutorial, which holds the keys and goes back to the menu', () => {
    const { runFor } = setup();
    fireEvent.click(tankFrame());

    click('Pause (Space)');
    openSetting('Tutorial');
    const tour = screen.getByRole('dialog', { name: 'The boss' });
    // In a fight there is no setup panel to show.
    expect(tour).toHaveTextContent('1 of 7');
    fireEvent.keyDown(window, { code: 'Space' });
    fireEvent.keyDown(window, { code: 'Digit3' });
    runFor(100);
    click('Skip');

    expect(screen.getByRole('dialog', { name: 'Paused' })).toBeInTheDocument();
    click('Resume');
    expect(
      screen.getByRole('button', { name: 'Instant Heal, key 3, 40 mana' }),
    ).toBeInTheDocument();
  });

  it('leaves a switched-off attack out of the round', () => {
    const { runFor } = setup();
    const timeline = () => screen.getByRole('complementary', { name: 'Timeline' });
    click('Pause (Space)');
    openSetting('Boss');
    // Locked during a round.
    expect(screen.getByRole('checkbox', { name: 'Crush' })).toBeDisabled();
    click('Done');

    click('Quit to setup');
    openTab('Boss');
    fireEvent.click(screen.getByRole('checkbox', { name: 'Crush' }));
    click('Start');
    runFor(100);

    expect(timeline()).not.toHaveTextContent('Crush');
    expect(timeline()).toHaveTextContent('Ambush');
  });
});

describe('menus', () => {
  it('pauses into a menu, and resumes or quits from it', () => {
    const { runFor } = setup();
    fireEvent.keyDown(window, { code: 'Space' });
    expect(screen.getByRole('dialog', { name: 'Paused' })).toBeInTheDocument();
    // Behind the dialog the button stays in its place, under its new name.
    expect(
      screen.getByRole('button', { name: 'Resume (Space)', hidden: true }),
    ).toBeInTheDocument();

    fireEvent.keyDown(window, { code: 'Space' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    runFor(3000);
    click('Pause (Space)');
    click('Quit to setup');

    expect(screen.getByRole('button', { name: 'Start' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Setup' })).toBeInTheDocument();
  });

  it('leaves Space to the menu or dialog that has the focus', () => {
    setup();
    click('Pause (Space)');
    click('Settings');

    fireEvent.keyDown(screen.getByRole('menuitem', { name: 'Tutorial' }), { code: 'Space' });
    fireEvent.keyDown(screen.getByRole('button', { name: 'Resume', hidden: true }), {
      code: 'Space',
    });

    expect(screen.getByRole('dialog', { name: 'Paused', hidden: true })).toBeInTheDocument();
  });

  it('says what each attack does before it is chosen', () => {
    render(<GameScreen controller={createFightController(firstFight)} />);
    openTab('Boss');

    for (const attack of firstFight.mechanics.filter((entry) => entry.switchable)) {
      expect(screen.getByRole('checkbox', { name: attack.name })).toHaveAccessibleDescription(
        attack.description!,
      );
    }
  });

  it('shows the result in place of the battlefield until something is chosen', () => {
    const { runFor } = setup();
    runFor(30_000);
    expect(screen.getByRole('region', { name: 'Result' })).toHaveTextContent('Defeat');
    expect(screen.queryByRole('complementary', { name: 'Timeline' })).not.toBeInTheDocument();

    click('Change setup');

    expect(screen.queryByRole('region', { name: 'Result' })).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Setup' })).toBeInTheDocument();
  });

  it('goes through the classes one at a time, round from either end', () => {
    render(<GameScreen controller={createFightController(firstFight)} />);
    const shown = () => screen.getByRole('article');

    click('Previous class');
    expect(shown()).toHaveTextContent('The Vitalist');
    // The class on show is the one the action bar is for.
    expect(screen.getByRole('button', { name: /^Strike, key 1,/ })).toBeInTheDocument();
    click('Next class');
    expect(shown()).toHaveTextContent('The Classic');
  });

  it('always shows how hard the class is', () => {
    render(<GameScreen controller={createFightController(firstFight)} />);
    const rating = () => screen.getByRole('img', { name: / of 5$/ });

    expect(rating()).toHaveAccessibleName('1 of 5');
    expect(document.querySelectorAll('.rating-filled')).toHaveLength(1);
    click('Next class');
    expect(rating()).toHaveAccessibleName('2 of 5');
    expect(document.querySelectorAll('.rating-filled')).toHaveLength(2);
  });

  it('swaps the abilities for the finer points, when asked', () => {
    render(<GameScreen controller={createFightController(firstFight)} />);
    const toggle = () => screen.getByRole('switch', { name: 'Advanced description' });

    fireEvent.click(toggle());
    expect(screen.queryByRole('list', { name: 'Abilities' })).not.toBeInTheDocument();
    expect(screen.getByRole('img', { name: '1 of 5' })).toBeInTheDocument();
    // It stays on for the next class.
    click('Next class');
    expect(screen.queryByRole('list', { name: 'Abilities' })).not.toBeInTheDocument();

    fireEvent.click(toggle());
    expect(screen.getByRole('list', { name: 'Abilities' })).toBeInTheDocument();
  });

  it('offers the classes before a fight, and the battlefield once it starts', () => {
    render(<GameScreen controller={createFightController(firstFight)} />);
    const dot = (name: string) => screen.getByRole('button', { name });
    expect(dot('The Classic')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('article', { name: 'The Classic' })).toBeInTheDocument();
    expect(screen.queryByRole('complementary', { name: 'Timeline' })).not.toBeInTheDocument();

    expect(screen.queryByRole('meter', { name: 'The Warden health' })).not.toBeInTheDocument();

    expect(screen.queryByRole('meter', { name: 'Mana' })).not.toBeInTheDocument();

    click('Start');

    expect(screen.getByRole('meter', { name: 'The Warden health' })).toBeInTheDocument();
    expect(screen.getByRole('meter', { name: 'Mana' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Setup' })).not.toBeInTheDocument();
    expect(screen.getByRole('complementary', { name: 'Timeline' })).toBeInTheDocument();
  });
});
