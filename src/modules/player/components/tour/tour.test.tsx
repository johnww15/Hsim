// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { firstFight } from '../../../encounters';
import { createFightController } from '../../controller/fightController';
import { FightScreen } from '../fight/FightScreen';
import { click, openTab } from '../testScreen';
import { tourSteps } from './steps';

const steps = tourSteps({
  moveKeys: 'W, S, A, D',
  hasGrid: true,
  enrageMs: firstFight.enrage?.afterMs,
});

function startTour() {
  const controller = createFightController(firstFight);
  render(<FightScreen controller={controller} />);
  openTab('Mechanics');
  click('Tutorial');
  return controller;
}

describe('tutorial', () => {
  it('walks through the menus and a fight, with something on screen for each step', () => {
    const controller = startTour();
    for (const [index, step] of steps.entries()) {
      expect(screen.getByRole('dialog', { name: step.title })).toHaveTextContent(
        `${index + 1} of ${steps.length}`,
      );
      if (step.target) {
        expect(document.querySelector(step.target), step.title).not.toBeNull();
      }
      click(index === steps.length - 1 ? 'Done' : 'Next');
    }

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    // Nothing was started, and the player is back on the tab they were on.
    expect(controller.getSnapshot().status).toBe('ready');
    expect(screen.getByRole('tab', { name: 'Mechanics' })).toHaveAttribute('aria-selected', 'true');
  });

  it('goes through the tabs in order and ends on starting the fight', () => {
    const tabs = steps.flatMap((step) => (step.screen === 'setup' ? [step.tab] : []));
    expect([...new Set(tabs.slice(0, -3))]).toEqual(['class', 'mechanics', 'keys', 'options']);
    expect(steps.at(-1)!.title).toBe('Ready');
  });

  it('keeps to plain points, without semicolons, colons or dashes', () => {
    for (const point of steps.flatMap((step) => step.points)) {
      expect(point).not.toMatch(/[;:]| - /);
    }
  });

  it('ends when the right arrow is pressed on the last step', () => {
    startTour();
    const press = () => fireEvent.keyDown(screen.getByRole('dialog'), { key: 'ArrowRight' });
    for (let i = 1; i < steps.length; i++) {
      press();
    }
    expect(screen.getByRole('dialog', { name: steps.at(-1)!.title })).toBeInTheDocument();
    press();

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('starts from the beginning each time', () => {
    startTour();
    click('Next');
    click('Skip');
    click('Tutorial');

    expect(screen.getByRole('dialog', { name: 'Welcome' })).toBeInTheDocument();
  });
});
