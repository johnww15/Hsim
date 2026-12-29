// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { abilitySchema } from '../../../abilities';
import { click, noPools, setup } from '../testScreen';

const smite = abilitySchema.parse({
  id: 'smite',
  name: 'Smite',
  target: 'enemy',
  castMs: 0,
  cooldownMs: 0,
  effects: [{ type: 'damage', amount: 50 }],
});

describe('a healer who attacks', () => {
  it('hits with nothing selected, and gets a damage column in the results', () => {
    const { runFor, meter } = setup({ ...noPools, abilities: [smite] });
    fireEvent.keyDown(window, { code: 'Digit1' });
    expect(meter('Boss health')).toBe(7150);

    runFor(60_000);
    click('Results');
    expect(screen.getByRole('table', { name: 'Abilities' })).toHaveTextContent('Damage');
    expect(screen.getByRole('table', { name: 'Abilities' })).toHaveTextContent('Smite100050');
  });
});
