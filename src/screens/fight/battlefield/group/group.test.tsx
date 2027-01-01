// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { setup, tankFrame } from '@/screens/testing/testScreen';

describe('group frames', () => {
  it('shows what each member does beside their name', () => {
    setup();

    const roles = ['Tank', 'Ranged DPS', 'Ranged DPS', 'Melee DPS', 'Healer'];
    expect(screen.getAllByRole('img', { name: /DPS|^Tank$|^Healer$/ })).toHaveLength(roles.length);
    expect(screen.getByRole('button', { name: /^Rogue.*Melee DPS/ })).toBeInTheDocument();
  });

  it('shows five group members and heals the one clicked', () => {
    const { runFor, meter } = setup();
    for (const name of ['Tank', 'Archer', 'Mage', 'Rogue', 'You']) {
      expect(screen.getByRole('meter', { name: `${name} health` })).toBeInTheDocument();
    }
    runFor(6000);
    const before = meter('Mage health');
    fireEvent.click(screen.getByRole('button', { name: /^Mage/ }));
    fireEvent.keyDown(window, { code: 'Digit3' });
    runFor(100);

    expect(meter('Mage health')).toBeGreaterThan(before);
  });

  it('casts on the hovered frame without changing the target', () => {
    const { runFor, meter } = setup();
    runFor(6000);
    fireEvent.click(tankFrame());
    const mage = screen.getByRole('button', { name: /^Mage/ });
    const before = meter('Mage health');

    fireEvent.pointerEnter(mage);
    fireEvent.keyDown(window, { code: 'Digit3' });
    runFor(100);

    expect(meter('Mage health')).toBeGreaterThan(before);
    expect(tankFrame()).toHaveAttribute('aria-pressed', 'true');
    expect(mage).toHaveAttribute('aria-pressed', 'false');
  });

  it('casts on the target once the pointer leaves the frame', () => {
    const { runFor, meter } = setup();
    runFor(6000);
    fireEvent.click(tankFrame());
    const mage = screen.getByRole('button', { name: /^Mage/ });
    const mageBefore = meter('Mage health');
    const tankBefore = meter('Tank health');

    fireEvent.pointerEnter(mage);
    fireEvent.pointerLeave(mage);
    fireEvent.keyDown(window, { code: 'Digit3' });
    runFor(100);

    expect(meter('Tank health')).toBeGreaterThan(tankBefore);
    expect(meter('Mage health')).toBe(mageBefore);
  });

  it('casts the group heal with no target selected', () => {
    const { runFor, meter } = setup();
    runFor(6000);
    const before = meter('Mage health');
    fireEvent.keyDown(window, { code: 'Digit4' });

    runFor(3000);

    expect(meter('Mana')).toBeLessThan(800);
    expect(meter('Mage health')).toBeGreaterThan(before);
  });

  it('draws the shield on the health bar with its remaining time', () => {
    const { runFor } = setup();
    const shieldBar = () =>
      screen.getByRole('meter', { name: 'Mage health' }).querySelector<HTMLElement>('.bar-shield');
    fireEvent.click(screen.getByRole('button', { name: /^Mage/ }));
    fireEvent.keyDown(window, { code: 'Digit5' });
    runFor(100);

    expect(screen.getByRole('img', { name: 'Shield 8s' })).toBeInTheDocument();
    // 2500 of 6000 health, pushed against the right edge because the Mage is full.
    expect(parseFloat(shieldBar()!.style.width)).toBeCloseTo(41.67, 1);
    expect(parseFloat(shieldBar()!.style.left)).toBeCloseTo(58.33, 1);

    runFor(8000);
    expect(screen.queryByRole('img', { name: /^Shield/ })).not.toBeInTheDocument();
    expect(shieldBar()).toBeNull();
  });

  it('shows a heal over time beside a shield and ticks it', () => {
    const { runFor, meter } = setup();
    runFor(6000);
    const tank = screen.getByRole('button', { name: /^Tank/ });
    fireEvent.click(tank);
    fireEvent.keyDown(window, { code: 'Digit6' });
    runFor(1500);
    fireEvent.keyDown(window, { code: 'Digit5' });
    runFor(100);

    expect(screen.getByRole('img', { name: 'Regen 8s' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Shield 8s' })).toBeInTheDocument();
    const before = meter('Tank health');
    runFor(500);
    expect(meter('Tank health')).toBeGreaterThan(before);
  });

  it('greys an effect square clockwise as its time runs out', () => {
    const { runFor } = setup();
    fireEvent.click(screen.getByRole('button', { name: /^Mage/ }));
    fireEvent.keyDown(window, { code: 'Digit5' });
    runFor(2000);

    // A quarter of the shield's 8 seconds.
    const square = screen.getByRole('img', { name: 'Shield 6s' });
    expect(square.style.getPropertyValue('--elapsed')).toBe('90deg');
  });

  it('cleanses venom off the frame that has it', () => {
    const { runFor } = setup();
    const poisoned = () => screen.queryByRole('img', { name: /^Venom/ });
    // The first Venom lands between 6 and 9 seconds in.
    for (let second = 0; second < 10 && !poisoned(); second++) {
      runFor(1000);
    }

    fireEvent.pointerEnter(poisoned()!.closest('button')!);
    fireEvent.keyDown(window, { code: 'Digit7' });
    runFor(100);

    expect(poisoned()).not.toBeInTheDocument();
  });

  it('marks a frame in words when health runs low', () => {
    const { runFor, meter } = setup();
    expect(screen.queryByText('LOW')).not.toBeInTheDocument();

    for (let second = 0; second < 40 && meter('Tank health') >= 3500; second++) {
      runFor(1000);
    }

    expect(tankFrame()).toHaveTextContent('LOW');
  });
});
