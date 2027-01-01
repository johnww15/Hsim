// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BOSSES } from '@/content';
import { createFightController } from '@/screens/controller/fightController';
import { GameScreen } from '@/screens/GameScreen';

describe('the count before a fight', () => {
  beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }));
  afterEach(() => vi.useRealTimers());

  const second = () => act(() => vi.advanceTimersByTime(1000));
  const shown = () => document.querySelector('.countdown');
  const begin = () => {
    const controller = createFightController(BOSSES);
    render(
      <GameScreen
        controller={controller}
        countMs={1000}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    return controller;
  };

  it('lays out the fight and counts down before it begins', () => {
    const controller = begin();

    expect(shown()).toHaveTextContent('3');
    expect(screen.getByRole('button', { name: /^Pause/ })).toBeDisabled();
    second();
    expect(shown()).toHaveTextContent('2');
    second();
    expect(shown()).toHaveTextContent('1');
    expect(controller.getSnapshot().status).toBe('ready');

    second();
    expect(shown()).toHaveTextContent('Start!');
    expect(controller.getSnapshot().status).toBe('running');
    second();
    expect(shown()).toBeNull();
  });

  it('ignores ability keys until the fight begins', () => {
    const controller = begin();
    fireEvent.keyDown(window, { code: 'Digit1' });

    expect(controller.getSnapshot().units['healer']!.casting).toBeFalsy();
  });
});
