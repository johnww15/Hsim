// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { abilitySchema } from '../../../abilities';
import { click, noPools, setup, tankFrame } from '../testScreen';

const transfer = abilitySchema.parse({
  id: 'transfer',
  name: 'Transfer',
  target: 'ally',
  castMs: 0,
  cooldownMs: 0,
  effects: [{ type: 'transferHealth', amount: 100 }],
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
  effects: [{ type: 'damage' as const, amount: 500 }],
};

describe('a healer who moves health', () => {
  it('gets a moved column in the results, and no damage column', () => {
    const { runFor, meter } = setup({ ...noPools, abilities: [transfer], mechanics: [blow] });
    fireEvent.click(tankFrame());
    runFor(200);
    fireEvent.keyDown(window, { code: 'Digit1' });
    expect(meter('Tank health')).toBe(600);

    // The second blow, after the enrage, kills the tank and ends the fight.
    runFor(600_000);
    click('Results');
    const table = screen.getByRole('table', { name: 'Abilities' });
    expect(table).toHaveTextContent('Moved');
    expect(table).not.toHaveTextContent('Damage');
  });
});
