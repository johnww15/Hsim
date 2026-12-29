// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { firstFight } from '../../../encounters';
import { setup, tankFrame } from '../testScreen';

describe('dialogs', () => {
  it('pauses and explains the abilities in the tutorial', () => {
    const { runFor } = setup();
    fireEvent.click(tankFrame());

    fireEvent.click(screen.getByRole('button', { name: 'Show tutorial' }));
    const dialog = screen.getByRole('dialog', { name: 'How to play' });
    for (const ability of firstFight.abilities) {
      expect(dialog).toHaveTextContent(ability.description!);
    }
    fireEvent.keyDown(window, { code: 'KeyP' });
    fireEvent.keyDown(window, { code: 'Digit3' });
    runFor(100);
    fireEvent.click(screen.getByRole('button', { name: 'Got it' }));

    expect(screen.getByRole('heading', { name: 'Paused' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Mend, key 3, 40 mana' })).toBeInTheDocument();
  });

  it('leaves a switched-off attack out of the round', async () => {
    const { runFor } = setup();
    const timeline = screen.getByRole('complementary', { name: 'Timeline' });
    fireEvent.click(screen.getByRole('button', { name: 'Mechanics' }));
    const crush = await screen.findByRole('checkbox', { name: 'Crush' });
    // Locked during a round, which opening the dialog pauses.
    expect(crush).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));

    // Unhealed, the round is lost well before this.
    fireEvent.click(screen.getByRole('button', { name: /^Resume/ }));
    runFor(60_000);
    fireEvent.click(screen.getByRole('button', { name: 'Mechanics' }));
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Crush' }));
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    fireEvent.click(screen.getByRole('button', { name: 'Restart' }));

    expect(timeline).not.toHaveTextContent('Crush');
    expect(timeline).toHaveTextContent('Ambush');
  });
});
