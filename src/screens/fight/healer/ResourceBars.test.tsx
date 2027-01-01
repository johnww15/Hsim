// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { abilitySchema } from '../../../rules/casting';
import { click, noPools, setup, tankFrame } from '../../testing/testScreen';

const borrow = abilitySchema.parse({
  id: 'borrow',
  name: 'Borrow',
  target: 'ally',
  cost: { strain: 100 },
  castMs: 0,
  cooldownMs: 0,
  effects: [{ type: 'heal', amount: 100 }],
});

const owing = {
  ...noPools,
  units: noPools.units.map((unit) =>
    unit.id === noPools.healerId ? { ...unit, resources: { strain: { drain: 0.1 } } } : unit,
  ),
  abilities: [borrow],
  mechanics: [],
};

describe('a healer with strain instead of mana', () => {
  it('shows its bar and cost, and counts it in the results', () => {
    const { runFor, meter } = setup(owing);
    expect(screen.queryByRole('meter', { name: 'Mana' })).not.toBeInTheDocument();
    expect(meter('Strain')).toBe(0);

    fireEvent.click(tankFrame());
    click('Borrow, key 1, 100 strain');
    expect(meter('Strain')).toBe(100);
    runFor(1100);
    expect(meter('Strain')).toBe(90);
    expect(screen.getByText('90 strain')).toBeInTheDocument();
  });
});
