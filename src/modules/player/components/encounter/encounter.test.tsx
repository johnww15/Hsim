// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { firstFight } from '../../../encounters';
import { createFightController } from '../../controller/fightController';
import { FightScreen } from '../fight/FightScreen';
import { noPools, openSetting, setup } from '../testScreen';

describe('grid and timeline', () => {
  it('moves on the grid with W, A, S and D and stops at the edge', () => {
    setup();
    const at = (row: number, column: number) =>
      screen.getByRole('img', { name: `Your position: row ${row}, column ${column}` });
    for (const code of ['KeyW', 'KeyW', 'KeyW', 'KeyA', 'KeyA']) {
      fireEvent.keyDown(window, { code });
    }
    expect(at(1, 1)).toBeInTheDocument();
    for (const code of ['KeyS', 'KeyD']) {
      fireEvent.keyDown(window, { code });
    }
    expect(at(2, 2)).toBeInTheDocument();
  });

  it('offers a smaller or larger grid before a fight', () => {
    render(<FightScreen controller={createFightController(noPools)} />);
    const squares = () =>
      screen.getByRole('img', { name: /^Your position/ }).querySelectorAll('.dodge-square');
    expect(squares()).toHaveLength(25);

    openSetting(/Grid size/);
    fireEvent.click(screen.getByRole('menuitemradio', { name: '7×7' }));
    expect(squares()).toHaveLength(49);
    expect(screen.getByRole('img', { name: 'Your position: row 4, column 4' })).toBeInTheDocument();
  });

  it('marks a pool on the grid until it lands', () => {
    const { runFor } = setup(firstFight);
    const grid = () => screen.getByRole('img', { name: /^Your position/ });
    // The first Eruption lands at 9 seconds, after 2.5 seconds of warning.
    runFor(7000);
    expect(grid()).toHaveAccessibleName(/pool to avoid at row 3, column 3/);

    runFor(2500);
    expect(grid()).not.toHaveAccessibleName(/pool to avoid/);
  });

  it('shrinks the fill of a pool as its time runs out', () => {
    const { runFor } = setup(firstFight);
    const left = () =>
      Number(document.querySelector<HTMLElement>('.pool')!.style.getPropertyValue('--left'));
    // The first Eruption appears at 5 seconds and lands at 9.
    runFor(6000);
    expect(left()).toBeCloseTo(0.75);
    runFor(2000);
    expect(left()).toBeCloseTo(0.25);
  });

  it('moves attacks down the timeline and freezes on pause', () => {
    const { runFor } = setup();
    const timeline = screen.getByRole('complementary', { name: 'Timeline' });
    expect(timeline).toHaveTextContent('Crush8s');
    expect(timeline).toHaveTextContent('Enrage in 75s');

    runFor(3000);
    expect(timeline).toHaveTextContent('Crush5s');

    fireEvent.keyDown(window, { code: 'KeyP' });
    runFor(3000);
    expect(timeline).toHaveTextContent('Crush5s');
    expect(timeline).not.toHaveTextContent('Venom');
  });
});
