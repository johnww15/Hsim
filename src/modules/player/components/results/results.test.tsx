// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { setup, tankFrame } from '../testScreen';

describe('results', () => {
  it('shows statistics and the log once a fight is over', async () => {
    const { runFor } = setup();
    expect(screen.queryByRole('button', { name: 'Results' })).not.toBeInTheDocument();
    fireEvent.click(tankFrame());
    fireEvent.keyDown(window, { code: 'Digit3' });
    runFor(60_000);

    fireEvent.click(screen.getByRole('button', { name: 'Results' }));
    expect(await screen.findByRole('table', { name: 'Abilities' })).toHaveTextContent('Mend140');
    expect(screen.getByRole('table', { name: 'Party' })).toHaveTextContent('Tank');
    const graph = screen.getByRole('img', { name: 'Damage and healing over time' });
    expect(graph).toHaveTextContent('Crush');
    expect(graph).toHaveTextContent('Mend');
    fireEvent.keyDown(graph, { key: 'ArrowRight' });
    expect(screen.getByText(/^0 to 3s: damage \d+\/s/)).toHaveTextContent('Mend');

    fireEvent.click(screen.getByRole('tab', { name: 'Combat log' }));
    const log = screen.getByRole('list', { name: 'Combat log' });
    expect(log).toHaveTextContent('Crush hits Tank');
    expect(log).toHaveTextContent('Tank dies');
    expect(log).not.toHaveTextContent('Melee');
  });

  it('says there is more to scroll to until the end is reached', async () => {
    const { runFor } = setup();
    runFor(60_000);
    fireEvent.click(screen.getByRole('button', { name: 'Results' }));
    const table = await screen.findByRole('table', { name: 'Abilities' });
    // Nothing is laid out here, so the sizes are given.
    const content = table.closest<HTMLElement>('.results-content')!;
    Object.defineProperties(content, {
      scrollHeight: { value: 600 },
      clientHeight: { value: 400 },
    });

    fireEvent.scroll(content);
    expect(screen.getByText('More below ↓')).toBeInTheDocument();

    fireEvent.scroll(content, { target: { scrollTop: 200 } });
    expect(screen.queryByText('More below ↓')).not.toBeInTheDocument();
  });
});
