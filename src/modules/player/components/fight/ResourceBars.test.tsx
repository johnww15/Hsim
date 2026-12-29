// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { abilitySchema } from '../../../abilities';
import { click, noPools, setup, tankFrame } from '../testScreen';

const borrow = abilitySchema.parse({
  id: 'borrow',
  name: 'Borrow',
  target: 'ally',
  cost: { debt: 100 },
  castMs: 0,
  cooldownMs: 0,
  effects: [{ type: 'heal', amount: 100 }],
});

const owing = {
  ...noPools,
  units: noPools.units.map((unit) =>
    unit.id === noPools.healerId ? { ...unit, resources: { debt: { drain: 0.1 } } } : unit,
  ),
  abilities: [borrow],
  mechanics: [],
};

describe('a healer with a debt instead of mana', () => {
  it('shows its bar and cost, and counts it in the results', () => {
    const { runFor, meter } = setup(owing);
    expect(screen.queryByRole('meter', { name: 'Mana' })).not.toBeInTheDocument();
    expect(meter('Debt')).toBe(0);

    fireEvent.click(tankFrame());
    click('Borrow, key 1, 100 debt');
    expect(meter('Debt')).toBe(100);
    runFor(1100);
    expect(meter('Debt')).toBe(90);
    expect(screen.getByText('90 owed')).toBeInTheDocument();
  });
});
