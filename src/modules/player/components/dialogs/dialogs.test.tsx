// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { firstFight } from '../../../encounters';
import { createFightController } from '../../controller/fightController';
import { FightScreen } from '../fight/FightScreen';
import { click, openSetting, openTab, setup, tankFrame } from '../testScreen';

describe('dialogs', () => {
  it('pauses and explains the abilities in the tutorial', () => {
    const { runFor } = setup();
    fireEvent.click(tankFrame());

    click('Pause (Space)');
    openSetting('Tutorial');
    const dialog = screen.getByRole('dialog', { name: 'How to play' });
    for (const ability of firstFight.abilities) {
      expect(dialog).toHaveTextContent(ability.description!);
    }
    fireEvent.keyDown(window, { code: 'Space' });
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
    click('Pause (Space)');
    openSetting('Mechanics');
    // Locked during a round.
    expect(screen.getByRole('checkbox', { name: 'Crush' })).toBeDisabled();
    click('Done');

    click('Quit to setup');
    openTab('Mechanics');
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
    render(<FightScreen controller={createFightController(firstFight)} />);
    openTab('Mechanics');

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
    render(<FightScreen controller={createFightController(firstFight)} />);
    const shown = () => screen.getByRole('article');

    click('Previous class');
    expect(shown()).toHaveTextContent('Staying alive is as much the job');
    // The class on show is the one the action bar is for.
    expect(screen.getByRole('button', { name: /^Strike, key 1,/ })).toBeInTheDocument();
    click('Next class');
    expect(shown()).toHaveTextContent('Base Healer');
  });

  it('swaps the abilities for how hard the class is, when asked', () => {
    render(<FightScreen controller={createFightController(firstFight)} />);
    const slide = () => screen.getByRole('article');
    const toggle = () => screen.getByRole('switch', { name: 'Advanced description' });

    fireEvent.click(toggle());
    expect(slide()).toHaveTextContent('Difficulty Easy');
    expect(document.querySelectorAll('.rating-filled')).toHaveLength(1);
    expect(screen.queryByRole('list', { name: 'Abilities' })).not.toBeInTheDocument();
    // It stays on for the next class.
    click('Next class');
    expect(slide()).toHaveTextContent('Moderate');

    fireEvent.click(toggle());
    expect(screen.getByRole('list', { name: 'Abilities' })).toBeInTheDocument();
  });

  it('offers the classes before a fight, and the battlefield once it starts', () => {
    render(<FightScreen controller={createFightController(firstFight)} />);
    const dot = (name: string) => screen.getByRole('button', { name });
    expect(dot('Base Healer')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('article', { name: 'Base Healer' })).toBeInTheDocument();
    expect(screen.queryByRole('complementary', { name: 'Timeline' })).not.toBeInTheDocument();

    expect(screen.queryByRole('meter', { name: 'Boss health' })).not.toBeInTheDocument();

    expect(screen.queryByRole('meter', { name: 'Mana' })).not.toBeInTheDocument();

    click('Start');

    expect(screen.getByRole('meter', { name: 'Boss health' })).toBeInTheDocument();
    expect(screen.getByRole('meter', { name: 'Mana' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Setup' })).not.toBeInTheDocument();
    expect(screen.getByRole('complementary', { name: 'Timeline' })).toBeInTheDocument();
  });
});
