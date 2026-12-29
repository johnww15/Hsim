// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { firstFight } from '../../../encounters';
import { createFightController } from '../../controller/fightController';
import { FightScreen } from '../fight/FightScreen';
import { setup, tankFrame } from '../testScreen';

describe('action bar', () => {
  const pick = async (slot: RegExp, choice: string) => {
    fireEvent.click(screen.getByRole('button', { name: slot }));
    fireEvent.click(await screen.findByRole('menuitem', { name: choice }));
  };
  it('shows the cooldown after an instant heal', () => {
    const { runFor } = setup();
    fireEvent.click(tankFrame());
    fireEvent.keyDown(window, { code: 'Digit3' });
    runFor(100);

    const mend = screen.getByRole('button', { name: 'Mend, key 3, 8s' });
    expect(mend.querySelector('.ability-countdown')).toHaveTextContent('8');
    expect(mend).toHaveTextContent('40 mana');
  });

  it('explains an ability on hover', async () => {
    setup();
    fireEvent.pointerEnter(screen.getByRole('button', { name: /^Mend, key 3/ }));

    const tooltip = await screen.findByRole('tooltip');
    expect(tooltip).toHaveTextContent('Heals 200 · 40 mana · Instant · 8 s cooldown');
  });

  it('casts whatever was put on a slot, on the slot key', async () => {
    const controller = createFightController(firstFight);
    render(<FightScreen controller={controller} />);
    await pick(/^Heal, key 1,/, 'Empty');
    await pick(/^Empty slot, key 9/, 'Heal');

    expect(screen.getByRole('button', { name: /^Heal, key 9,/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    fireEvent.click(tankFrame());
    fireEvent.keyDown(window, { code: 'Digit1' });
    expect(screen.queryByRole('meter', { name: 'Cast' })).not.toBeInTheDocument();
    fireEvent.keyDown(window, { code: 'Digit9' });
    expect(screen.getByRole('meter', { name: 'Cast' })).toBeInTheDocument();
  });

  it('lets the bar change between rounds but not during one', async () => {
    const { runFor } = setup();
    fireEvent.click(screen.getByRole('button', { name: /^Shield, key 5/ }));
    expect(screen.queryByRole('menuitem')).not.toBeInTheDocument();

    runFor(21_000);
    fireEvent.click(screen.getByRole('button', { name: 'Change setup' }));
    await pick(/^Soothe, key 6/, 'Shield');
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));

    expect(screen.getByRole('button', { name: /^Shield, key 6/ })).toBeInTheDocument();
    // The slot it was already on keeps it.
    expect(screen.getByRole('button', { name: /^Shield, key 5/ })).toBeInTheDocument();
  });

  it('keeps showing the cost, marked, when mana runs short', () => {
    const { runFor } = setup();
    fireEvent.click(tankFrame());
    // Shields cost 60, so twenty of them use up most of the mana, even as it regenerates.
    for (let i = 0; i < 20; i++) {
      fireEvent.keyDown(window, { code: 'Digit5' });
      runFor(1500);
    }

    const group = screen.getByRole('button', { name: 'Group Heal, key 4, 120 mana, not enough' });
    expect(group.querySelector('.ability-cost-short')).toHaveTextContent('120 mana');
    expect(group).not.toHaveClass('ability-cooling');
  });
});
