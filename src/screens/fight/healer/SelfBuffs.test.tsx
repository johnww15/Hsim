// @vitest-environment jsdom
import { act, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { firstFight } from '@/content';
import { createFightController } from '@/screens/controller/fightController';
import { GameScreen } from '@/screens/GameScreen';

describe('self buffs', () => {
  it('shows a held weave by the resource bar and not on the frame', () => {
    const controller = createFightController(firstFight);
    render(<GameScreen controller={controller} />);
    act(() => {
      controller.setClass('weaver');
      controller.start();
      controller.cast('lifethread', 'tank');
    });

    const buffs = screen.getByRole('list', { name: 'Your buffs' });
    expect(within(buffs).getByRole('listitem')).toHaveTextContent(
      'Next non-instant heal becomes a heal over time',
    );
    const own = screen.getByRole('button', { name: /^You/ });
    expect(within(own).queryByRole('img', { name: /Lifethread/ })).not.toBeInTheDocument();
  });
});
