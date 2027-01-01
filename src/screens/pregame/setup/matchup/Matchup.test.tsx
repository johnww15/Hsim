// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BOSSES } from '../../../../content';
import { createFightController } from '../../../controller/fightController';
import { GameScreen } from '../../../GameScreen';

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const show = () => render(<GameScreen controller={createFightController(BOSSES)} />);

describe('the matchup beside Start', () => {
  it('names the class and the boss about to fight', () => {
    show();

    expect(screen.getByRole('button', { name: 'Class: The Classic' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Boss: The Warden' })).toBeInTheDocument();
  });

  it('says how large the group is, with nothing to press', () => {
    show();

    expect(screen.getByText('Group of 5')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Group of/ })).not.toBeInTheDocument();
  });

  it('goes to where each is chosen', () => {
    show();
    click('Boss: The Warden');
    expect(screen.getByRole('tab', { name: 'Boss' })).toHaveAttribute('aria-selected', 'true');

    click('Class: The Classic');
    expect(screen.getByRole('tab', { name: 'Class' })).toHaveAttribute('aria-selected', 'true');
  });

  it('marks what a change of class changed, and nothing before it', () => {
    const { container } = show();
    const side = () => screen.getByRole('button', { name: /^Class:/ });
    const slot = () => container.querySelector('.abilities > div')!;
    expect(side()).not.toHaveAttribute('data-changed');
    expect(slot()).not.toHaveAttribute('data-changed');

    click('Next class');
    expect(side()).toHaveAttribute('data-changed', 'a');
    expect(slot()).toHaveAttribute('data-changed', 'a');

    click('Next class');
    expect(side()).toHaveAttribute('data-changed', 'b');
  });

  it('says whether the fight has a grid, and goes to the setting', () => {
    show();
    click('Grid: 5×5');
    fireEvent.change(screen.getByRole('combobox', { name: 'Grid size' }), {
      target: { value: 'off' },
    });

    expect(screen.getByRole('button', { name: 'Grid: Off' })).toBeInTheDocument();
  });

  it('shows the speed the fight will run at', () => {
    show();
    click('1× speed');
    fireEvent.change(screen.getByRole('combobox', { name: 'Game speed' }), {
      target: { value: '1.5' },
    });

    expect(screen.getByRole('button', { name: '1.5× speed' })).toBeInTheDocument();
  });

  it('offers the grid on the boss card too, as the same setting', () => {
    show();
    click('Boss: The Warden');
    fireEvent.change(screen.getByRole('combobox', { name: 'Grid size' }), {
      target: { value: 'off' },
    });
    expect(screen.getByRole('button', { name: 'Grid: Off' })).toBeInTheDocument();

    click('Grid: Off');
    expect(screen.getByRole('combobox', { name: 'Grid size' })).toHaveValue('off');
  });

  it('marks only the slot an ability is put in', () => {
    const { container } = show();
    const slots = () => [...container.querySelectorAll('.abilities > div')];
    fireEvent.click(screen.getAllByRole('button', { name: /^Empty slot/ })[0]!);
    fireEvent.click(screen.getByRole('menuitem', { name: /^Heal/ }));

    const changed = slots().flatMap((slot, i) => (slot.hasAttribute('data-changed') ? [i] : []));
    expect(changed).toEqual([8]);
  });

  it('follows a change of class', () => {
    show();
    click('Next class');

    expect(screen.getByRole('button', { name: 'Class: The Weaver' })).toBeInTheDocument();
  });
});
