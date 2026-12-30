// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { firstFight } from '../../../encounters';
import { createFightController } from '../../controller/fightController';
import { FightScreen } from '../fight/FightScreen';
import { choose, click, noPools, openTab, setup } from '../testScreen';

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
    click('Start');
    expect(squares()).toHaveLength(25);
    click('Pause (Space)');
    click('Quit to setup');

    openTab('Options');
    choose('Grid size', '7');
    click('Start');
    expect(squares()).toHaveLength(49);
    expect(screen.getByRole('img', { name: 'Your position: row 4, column 4' })).toBeInTheDocument();
  });

  it('can be turned off, taking the pools with it', () => {
    const controller = createFightController(firstFight);
    render(<FightScreen controller={controller} />);
    openTab('Options');
    choose('Grid size', 'off');
    click('Start');

    expect(screen.queryByRole('img', { name: /^Your position/ })).not.toBeInTheDocument();
    const { encounter } = controller.getSnapshot();
    expect(encounter.mechanics.filter((entry) => entry.pool)).toEqual([]);
    expect(encounter.mechanics.length).toBeGreaterThan(0);
  });

  it('previews the grid chosen beside the options', () => {
    render(<FightScreen controller={createFightController(noPools)} />);
    openTab('Options');
    const preview = () => screen.getByRole('figure', { name: 'Preview of the fight' });

    choose('Grid size', '3');
    expect(preview().querySelectorAll('.dodge-square')).toHaveLength(9);
    choose('Grid size', 'off');
    expect(preview().querySelector('.dodge-square')).toBeNull();
    expect(preview()).toHaveTextContent('Tank');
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

    fireEvent.keyDown(window, { code: 'Space' });
    runFor(3000);
    expect(timeline).toHaveTextContent('Crush5s');
    expect(timeline).not.toHaveTextContent('Venom');
  });

  it('shows the boss casting only just before an attack lands', () => {
    const { runFor } = setup(firstFight);
    const cast = () => screen.queryByRole('meter', { name: 'Boss cast' });
    // The first Crush lands at 8 seconds.
    runFor(4900);
    expect(cast()).not.toBeInTheDocument();

    runFor(1600);
    expect(cast()).toHaveTextContent('Crush 1.5s');
    expect(cast()).toHaveAttribute('aria-valuenow', '1500');

    // As Crush lands, the next attack is three seconds off.
    runFor(1500);
    expect(cast()).toHaveTextContent('Ambush 3.0s');
  });

  it('drains the boss cast bar while a burst lasts', () => {
    const inferno = firstFight.mechanics.filter((entry) => entry.id === 'inferno');
    const { runFor } = setup({ ...firstFight, mechanics: inferno });
    runFor(22_000);

    const cast = screen.getByRole('meter', { name: 'Boss cast' });
    expect(cast).toHaveTextContent('Inferno 6.0s');
    expect(cast).toHaveAttribute('aria-valuenow', '6000');
  });

  it('keeps a burst on the cast bar while another attack is cast', () => {
    const both = firstFight.mechanics.filter((entry) => ['inferno', 'ambush'].includes(entry.id));
    const { runFor } = setup({ ...firstFight, mechanics: both });
    // Inferno runs from 20 to 28 seconds, and Ambush lands at 25.
    runFor(23_000);

    const cast = screen.getByRole('meter', { name: 'Boss cast' });
    expect(cast).toHaveTextContent('Inferno 5.0s');
    expect(cast).toHaveTextContent('Ambush 2.0s');
  });

  it('gives a burst one line, shared with an attack landing with it', () => {
    const both = firstFight.mechanics.filter((entry) => ['crush', 'inferno'].includes(entry.id));
    const { runFor } = setup({ ...firstFight, mechanics: both });
    const rows = () =>
      [...screen.getByRole('complementary', { name: 'Timeline' }).querySelectorAll('li')]
        .filter((row) => !row.textContent.includes('Enrage'))
        .map((row) => [row.textContent, row.style.getPropertyValue('--away'), row.className]);

    // Both land at 20 seconds, so their labels take a side each.
    runFor(14_000);
    const [crush, inferno] = rows();
    expect(crush![0]).toContain('Crush6s');
    expect(inferno![0]).toContain('Inferno6s');
    expect(inferno![1]).toBe(crush![1]);
    expect(crush![2]).toContain('timeline-right');
    expect(inferno![2]).toContain('timeline-left');

    // Once it starts, the cast bar takes over.
    runFor(7000);
    expect(rows().map(([text]) => text)).not.toContainEqual(expect.stringContaining('Inferno1'));
  });
});
