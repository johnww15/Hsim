// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { firstFight } from '../../../encounters';
import { setup } from '../testScreen';

describe('grid and timeline', () => {
  it('moves on the grid with W, A, S and D and stops at the edge', () => {
    setup();
    const at = (row: number, column: number) =>
      screen.getByRole('img', { name: `Your position: row ${row}, column ${column}` });
    for (const code of ['KeyW', 'KeyW', 'KeyA']) {
      fireEvent.keyDown(window, { code });
    }
    expect(at(1, 1)).toBeInTheDocument();
    for (const code of ['KeyS', 'KeyD']) {
      fireEvent.keyDown(window, { code });
    }
    expect(at(2, 2)).toBeInTheDocument();
  });

  it('marks a pool on the grid until it lands', () => {
    const { runFor } = setup(firstFight);
    const grid = () => screen.getByRole('img', { name: /^Your position/ });
    // The first Eruption lands at 9 seconds, after 2.5 seconds of warning.
    runFor(7000);
    expect(grid()).toHaveAccessibleName(/pool to avoid at row 2, column 2/);

    runFor(2500);
    expect(grid()).not.toHaveAccessibleName(/pool to avoid/);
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
