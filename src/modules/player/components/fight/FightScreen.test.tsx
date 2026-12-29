// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { firstFight } from '../../../encounters';
import { createFightController } from '../../controller/fightController';
import { FightScreen } from './FightScreen';

/** Pools need stepping out of the way, which most of these tests are not about. */
const noPools = { ...firstFight, mechanics: firstFight.mechanics.filter((entry) => !entry.pool) };

function setup(encounter = noPools) {
  const controller = createFightController(encounter, undefined, () => 1);
  render(<FightScreen controller={controller} />);
  fireEvent.click(screen.getByRole('button', { name: 'Start' }));
  const runFor = (ms: number) =>
    act(() => {
      for (let passed = 0; passed < ms; passed += 100) controller.frame(100);
    });
  const meter = (name: string) =>
    Number(screen.getByRole('meter', { name }).getAttribute('aria-valuenow'));
  return { controller, runFor, meter };
}

const tankFrame = () => screen.getByRole('button', { name: /Tank/ });

describe('FightScreen', () => {
  it('heals the clicked tank with the key', () => {
    const { runFor, meter } = setup();
    runFor(3000);
    fireEvent.click(tankFrame());
    fireEvent.keyDown(window, { code: 'Digit1' });
    expect(screen.getByRole('meter', { name: 'Cast' })).toBeInTheDocument();

    runFor(2500);

    expect(meter('Mana')).toBeLessThan(800);
    expect(meter('Tank health')).toBeGreaterThan(550);
  });

  it('casts from the button too', () => {
    setup();
    fireEvent.click(tankFrame());
    fireEvent.click(screen.getByRole('button', { name: /^Heal, key 1/ }));

    expect(screen.getByRole('meter', { name: 'Cast' })).toBeInTheDocument();
  });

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

  it('shows five party members and heals the one clicked', () => {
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
    // 250 of 600 health, pushed against the right edge because the Mage is full.
    expect(parseFloat(shieldBar()!.style.width)).toBeCloseTo(41.67, 1);
    expect(parseFloat(shieldBar()!.style.left)).toBeCloseTo(58.33, 1);

    runFor(8000);
    expect(screen.queryByRole('img', { name: /^Shield/ })).not.toBeInTheDocument();
    expect(shieldBar()).toBeNull();
  });

  it('shows a heal over time beside a shield and ticks it', () => {
    const { runFor, meter } = setup();
    runFor(6000);
    const mage = screen.getByRole('button', { name: /^Mage/ });
    fireEvent.click(mage);
    fireEvent.keyDown(window, { code: 'Digit6' });
    runFor(1500);
    fireEvent.keyDown(window, { code: 'Digit5' });
    runFor(100);

    expect(screen.getByRole('img', { name: 'Soothe 9s' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Shield 8s' })).toBeInTheDocument();
    const before = meter('Mage health');
    runFor(500);
    expect(meter('Mage health')).toBeGreaterThan(before);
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
    for (let second = 0; second < 10 && !poisoned(); second++) runFor(1000);

    fireEvent.pointerEnter(poisoned()!.closest('button')!);
    fireEvent.keyDown(window, { code: 'Digit7' });
    runFor(100);

    expect(poisoned()).not.toBeInTheDocument();
  });

  const pick = async (slot: RegExp, choice: string) => {
    fireEvent.click(screen.getByRole('button', { name: slot }));
    fireEvent.click(await screen.findByRole('menuitem', { name: choice }));
  };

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
    await pick(/^Soothe, key 6/, 'Shield');
    fireEvent.click(screen.getByRole('button', { name: 'Restart' }));

    expect(screen.getByRole('button', { name: /^Shield, key 6/ })).toBeInTheDocument();
    // The slot it was already on keeps it.
    expect(screen.getByRole('button', { name: /^Shield, key 5/ })).toBeInTheDocument();
  });

  it('moves on the grid with W, A, S and D and stops at the edge', () => {
    setup();
    const at = (row: number, column: number) =>
      screen.getByRole('img', { name: `Your position: row ${row}, column ${column}` });
    for (const code of ['KeyW', 'KeyW', 'KeyA']) fireEvent.keyDown(window, { code });
    expect(at(1, 1)).toBeInTheDocument();
    for (const code of ['KeyS', 'KeyD']) fireEvent.keyDown(window, { code });
    expect(at(2, 2)).toBeInTheDocument();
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

  it('marks a pool on the grid until it lands', () => {
    const { runFor } = setup(firstFight);
    const grid = () => screen.getByRole('img', { name: /^Your position/ });
    // The first Eruption lands at 9 seconds, after 2.5 seconds of warning.
    runFor(7000);
    expect(grid()).toHaveAccessibleName(/pool to avoid at row 2, column 2/);

    runFor(2500);
    expect(grid()).not.toHaveAccessibleName(/pool to avoid/);
  });

  it('moves attacks down the timeline and freezes on pause', () => {
    const { runFor } = setup();
    const timeline = screen.getByRole('complementary', { name: 'Timeline' });
    expect(timeline).toHaveTextContent('Crush8s');
    expect(timeline).toHaveTextContent('Enrage in 75s');

    runFor(3000);
    expect(timeline).toHaveTextContent('Crush5s');

    fireEvent.keyDown(window, { code: 'KeyP' });
    runFor(3000);
    expect(timeline).toHaveTextContent('Crush5s');
    expect(timeline).not.toHaveTextContent('Venom');
  });

  it('clears the cast bar when the fight ends mid-cast', () => {
    const { runFor } = setup();
    runFor(18_000);
    fireEvent.click(tankFrame());
    fireEvent.keyDown(window, { code: 'Digit1' });
    expect(screen.getByRole('meter', { name: 'Cast' })).toBeInTheDocument();

    runFor(2000);

    expect(screen.getByRole('heading', { name: 'Defeat' })).toBeInTheDocument();
    expect(screen.queryByRole('meter', { name: 'Cast' })).not.toBeInTheDocument();
  });

  it('asks for a target when none is selected', () => {
    setup();
    fireEvent.keyDown(window, { code: 'Digit1' });

    expect(screen.getByRole('status')).toHaveTextContent('Select a target');
  });

  it('replays a finished attempt', () => {
    const { runFor, meter } = setup();
    expect(screen.queryByRole('button', { name: 'Watch replay' })).not.toBeInTheDocument();
    fireEvent.click(tankFrame());
    fireEvent.keyDown(window, { code: 'Digit1' });
    runFor(30_000);
    const bossHealth = meter('Boss health');

    fireEvent.click(screen.getByRole('button', { name: 'Watch replay' }));
    expect(screen.getByText('Replay of your last attempt')).toBeInTheDocument();
    runFor(30_000);

    expect(screen.getByRole('heading', { name: 'Defeat' })).toBeInTheDocument();
    expect(meter('Boss health')).toBe(bossHealth);
  });

  it('shows defeat when the tank dies and can restart', () => {
    const { runFor, meter } = setup();
    runFor(21_000);
    expect(screen.getByRole('heading', { name: 'Defeat' })).toBeInTheDocument();
    expect(screen.getByText('The tank died')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Restart' }));
    expect(screen.getByText('Enrage in 75s')).toBeInTheDocument();

    expect(meter('Tank health')).toBe(1000);
  });

  it('marks a frame in words when health runs low', () => {
    const { runFor, meter } = setup();
    expect(screen.queryByText('LOW')).not.toBeInTheDocument();

    for (let second = 0; second < 40 && meter('Tank health') >= 350; second++) runFor(1000);

    expect(tankFrame()).toHaveTextContent('LOW');
  });
});
