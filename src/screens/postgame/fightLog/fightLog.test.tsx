// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { abilitySchema } from '@/rules/casting';
import { click, noPools, setup, tankFrame } from '@/screens/testing/testScreen';

const smite = abilitySchema.parse({
  id: 'smite',
  name: 'Smite',
  target: 'enemy',
  castMs: 0,
  cooldownMs: 0,
  effects: [{ type: 'damage', amount: 500 }],
});

const transfer = abilitySchema.parse({
  id: 'transfer',
  name: 'Transfer',
  target: 'ally',
  castMs: 0,
  cooldownMs: 0,
  effects: [{ type: 'transferHealth', amount: 1000 }],
});

/** One hit on the tank, so there is something to make up. */
const blow = {
  id: 'blow',
  name: 'Blow',
  sourceId: 'boss',
  firstMs: 100,
  everyMs: 600_000,
  targetIds: ['tank'],
  pick: 'all' as const,
  effects: [{ type: 'damage' as const, amount: 5000 }],
};

describe('fight log', () => {
  it('shows statistics and the log once a fight is over', () => {
    const { runFor } = setup();
    expect(screen.queryByRole('button', { name: 'Fight log' })).not.toBeInTheDocument();
    fireEvent.click(tankFrame());
    fireEvent.keyDown(window, { code: 'Digit3' });
    runFor(60_000);

    fireEvent.click(screen.getByRole('button', { name: 'Fight log' }));
    expect(screen.getByRole('table', { name: 'Abilities' })).toHaveTextContent('Instant Heal1400');
    expect(screen.getByRole('table', { name: 'Group' })).toHaveTextContent('Tank');
    const graph = screen.getByRole('img', { name: 'Damage and healing over time' });
    expect(graph).toHaveTextContent('Crush');
    expect(graph).toHaveTextContent('Instant Heal');
    fireEvent.keyDown(graph, { key: 'ArrowRight' });
    expect(screen.getByText(/^0 to 3s: damage \d+\/s/)).toHaveTextContent('Instant Heal');

    fireEvent.click(screen.getByRole('tab', { name: 'Combat log' }));
    const log = screen.getByRole('list', { name: 'Combat log' });
    expect(log).toHaveTextContent('Crush hits Tank');
    expect(log).toHaveTextContent('Tank dies');
    expect(log).not.toHaveTextContent('Melee');
  });

  it('says there is more to scroll to until the end is reached', () => {
    const { runFor } = setup();
    runFor(60_000);
    fireEvent.click(screen.getByRole('button', { name: 'Fight log' }));
    const table = screen.getByRole('table', { name: 'Abilities' });
    // Nothing is laid out here, so the sizes are given.
    const content = table.closest<HTMLElement>('.fight-log-content')!;
    Object.defineProperties(content, {
      scrollHeight: { value: 600 },
      clientHeight: { value: 400 },
    });

    fireEvent.scroll(content);
    expect(screen.getByText('More below ↓')).toBeInTheDocument();

    fireEvent.scroll(content, { target: { scrollTop: 200 } });
    expect(screen.queryByText('More below ↓')).not.toBeInTheDocument();
  });

  it('hits with nothing selected, and gets a damage column in the fight log', () => {
    const { runFor, meter } = setup({ ...noPools, abilities: [smite] });
    fireEvent.keyDown(window, { code: 'Digit1' });
    expect(meter('The Warden health')).toBe(71_500);

    runFor(60_000);
    click('Fight log');
    expect(screen.getByRole('table', { name: 'Abilities' })).toHaveTextContent('Damage');
    expect(screen.getByRole('table', { name: 'Abilities' })).toHaveTextContent('Smite1000500');
  });

  it('gets a moved column in the fight log, and no damage column', () => {
    const { runFor, meter } = setup({ ...noPools, abilities: [transfer], mechanics: [blow] });
    fireEvent.click(tankFrame());
    runFor(200);
    fireEvent.keyDown(window, { code: 'Digit1' });
    expect(meter('Tank health')).toBe(6000);

    // The second blow, after the enrage, kills the tank and ends the fight.
    runFor(600_000);
    click('Fight log');
    const table = screen.getByRole('table', { name: 'Abilities' });
    expect(table).toHaveTextContent('Moved');
    expect(table).not.toHaveTextContent('Damage');
  });
});
