// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { firstFight } from '@/content';
import { createFightController } from '@/screens/controller/fightController';
import { GameScreen } from '@/screens/GameScreen';
import { noPools, setup, tankFrame } from '@/screens/testing/testScreen';

describe('action bar', () => {
  const pick = (slot: RegExp, choice: string) => {
    fireEvent.click(screen.getByRole('button', { name: slot }));
    // A name is followed by a note when the ability has no slot.
    const named = new RegExp(`^${choice}(, not on bar)?$`);
    fireEvent.click(screen.getByRole('menuitem', { name: named }));
  };
  it('shows the cooldown after an instant heal', () => {
    const { runFor } = setup();
    fireEvent.click(tankFrame());
    fireEvent.keyDown(window, { code: 'Digit3' });
    runFor(100);

    const mend = screen.getByRole('button', { name: 'Instant Heal, key 3, 8s' });
    expect(mend.querySelector('.ability-countdown')).toHaveTextContent('8');
    expect(mend).toHaveTextContent('40 mana');
  });

  it('greys out what the shared cooldown holds back', () => {
    const { runFor } = setup();
    fireEvent.click(tankFrame());
    fireEvent.keyDown(window, { code: 'Digit3' });
    runFor(100);

    const button = (name: RegExp) => screen.getByRole('button', { name });
    expect(button(/^Group Heal, key 4,/)).toHaveClass('ability-waiting');
    expect(button(/^Group Heal, key 4,/)).not.toHaveClass('ability-cooling');
    runFor(2000);
    expect(button(/^Group Heal, key 4,/)).not.toHaveClass('ability-waiting');
  });

  it('explains an ability on hover', async () => {
    setup();
    fireEvent.pointerEnter(screen.getByRole('button', { name: /^Instant Heal, key 3/ }));

    const tooltip = await screen.findByRole('tooltip');
    expect(tooltip).toHaveTextContent('Target: One ally');
    expect(tooltip).toHaveTextContent('Heals one ally instantly.');
    expect(tooltip).toHaveTextContent('Heal: 2300');
    expect(tooltip).toHaveTextContent('Cooldown: 8 s');
    expect(tooltip).toHaveTextContent('Cost: 40 mana');
  });

  it('says how often a channel lands its healing', async () => {
    setup();
    fireEvent.pointerEnter(screen.getByRole('button', { name: /^Big Heal, key 8/ }));

    const tooltip = await screen.findByRole('tooltip');
    expect(tooltip).toHaveTextContent('6 s channel');
    expect(tooltip).toHaveTextContent('Heal per ally: 600 every 1 s');
  });

  it('hints at each ability in the list for a slot', async () => {
    render(<GameScreen controller={createFightController(firstFight)} />);
    fireEvent.click(screen.getByRole('button', { name: /^Heal, key 1,/ }));
    fireEvent.pointerEnter(screen.getByRole('menuitem', { name: 'Instant Heal' }));

    const hint = await screen.findByRole('tooltip');
    expect(hint).toHaveTextContent('Heals one ally instantly.');
    expect(hint).toHaveTextContent('40 mana · Instant · 8 s cooldown');
  });

  it('marks the abilities that have no slot, but not Empty', () => {
    render(<GameScreen controller={createFightController(firstFight)} />);
    pick(/^Heal, key 1,/, 'Empty');
    fireEvent.click(screen.getByRole('button', { name: /^Empty slot, key 1/ }));

    const shaded = screen
      .getAllByRole('menuitem')
      .filter((item) => item.classList.contains('picker-unplaced'));
    expect(shaded.map((item) => item.getAttribute('aria-label'))).toEqual(['Heal, not on bar']);
  });

  it('casts whatever was put on a slot, on the slot key', () => {
    const controller = createFightController(firstFight);
    render(<GameScreen controller={controller} />);
    pick(/^Heal, key 1,/, 'Empty');
    pick(/^Empty slot, key 9/, 'Heal');

    expect(screen.getByRole('button', { name: /^Heal, key 9,/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    fireEvent.click(tankFrame());
    fireEvent.keyDown(window, { code: 'Digit1' });
    expect(screen.queryByRole('meter', { name: 'Cast' })).not.toBeInTheDocument();
    fireEvent.keyDown(window, { code: 'Digit9' });
    expect(screen.getByRole('meter', { name: 'Cast' })).toBeInTheDocument();
  });

  it('flashes a button on each press of its key, during a fight', () => {
    setup();
    const flash = () => document.querySelector('.ability-press');
    fireEvent.keyDown(window, { code: 'Digit1' });
    const first = flash();
    expect(first).not.toBeNull();
    fireEvent.keyDown(window, { code: 'Digit1' });
    expect(flash()).not.toBe(first);
    expect(document.querySelectorAll('.ability-press')).toHaveLength(1);
  });

  it('lets the bar change between rounds but not during one', () => {
    const { runFor } = setup();
    fireEvent.click(screen.getByRole('button', { name: /^Shield, key 5/ }));
    expect(screen.queryByRole('menuitem')).not.toBeInTheDocument();

    runFor(21_000);
    fireEvent.click(screen.getByRole('button', { name: 'Change setup' }));
    pick(/^Regen, key 6/, 'Shield');
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));

    expect(screen.getByRole('button', { name: /^Shield, key 6/ })).toBeInTheDocument();
    // The slot it was already on keeps it.
    expect(screen.getByRole('button', { name: /^Shield, key 5/ })).toBeInTheDocument();
  });

  it('keeps showing the cost, marked, when mana runs short', () => {
    // Nothing attacks, so no shield is used up and pays mana back.
    const { runFor } = setup({ ...noPools, mechanics: [] });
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
