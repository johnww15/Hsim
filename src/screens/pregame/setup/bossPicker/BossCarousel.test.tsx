// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BOSS_METERS, BOSSES, firstBoss, firstFight, type BossProfile } from '../../../../content';
import { createMemoryBossStore } from '../../../../browser/saving/bossStore';
import { createMemorySwitchStore } from '../../../../browser/saving/switchStore';
import { createFightController } from '../../../controller/fightController';
import { GameScreen } from '../../../GameScreen';

/** A made-up second boss, to show that choosing between bosses works before there is one. */
const testBoss: BossProfile = {
  ...firstBoss,
  id: 'testBoss',
  name: 'Test boss',
  encounter: {
    ...firstFight,
    mechanics: [
      {
        ...firstFight.mechanics.find((entry) => entry.id === 'crush')!,
        id: 'testStomp',
        name: 'Stomp',
      },
    ],
  },
};

function controllerWith(
  bosses: BossProfile[],
  switches = createMemorySwitchStore(),
  chosen = createMemoryBossStore(),
) {
  return createFightController(
    bosses,
    undefined,
    undefined,
    undefined,
    switches,
    undefined,
    undefined,
    chosen,
  );
}

const openTab = () => fireEvent.click(screen.getByRole('tab', { name: 'Boss' }));
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

describe('choosing a boss', () => {
  it('shows the boss with its attacks, and no arrows while there is only one', () => {
    render(<GameScreen controller={controllerWith([firstBoss])} />);
    openTab();

    const card = screen.getByRole('article', { name: firstBoss.name });
    expect(card).toHaveTextContent(firstBoss.description);
    expect(screen.getByRole('checkbox', { name: 'Crush' })).toBeChecked();
    expect(screen.queryByRole('button', { name: 'Next boss' })).not.toBeInTheDocument();
  });

  it('rates the fight on each meter', () => {
    render(<GameScreen controller={controllerWith([firstBoss])} />);
    openTab();

    for (const { id, title } of BOSS_METERS) {
      expect(screen.getByRole('meter', { name: title })).toHaveAttribute(
        'aria-valuenow',
        String(firstBoss.meters[id]),
      );
    }
  });

  it('greys a rating once its attacks are switched off', () => {
    render(<GameScreen controller={controllerWith([firstBoss])} />);
    openTab();
    const dispelling = screen.getByRole('meter', { name: 'Dispelling' });
    fireEvent.click(screen.getByRole('checkbox', { name: 'Venom' }));

    expect(dispelling).toHaveAttribute('aria-valuetext', 'Not in this fight');
  });

  it('has a mechanic behind every rating above nothing', () => {
    for (const boss of BOSSES) {
      for (const { id } of BOSS_METERS) {
        const brought = boss.encounter.mechanics.some((entry) => entry.threats?.includes(id));
        expect(brought || boss.meters[id] === 0, `${boss.name} ${id}`).toBe(true);
      }
    }
  });

  it('greys the movement rating with the grid off', () => {
    const controller = controllerWith([firstBoss]);
    controller.setGrid('off');
    render(<GameScreen controller={controller} />);
    openTab();

    expect(screen.getByRole('meter', { name: 'Movement' })).toHaveAttribute(
      'aria-valuetext',
      'Not in this fight',
    );
  });

  it('says the fight is meant to be played whole, and sorts the movement mechanics apart', () => {
    render(<GameScreen controller={controllerWith([firstBoss])} />);
    openTab();

    expect(screen.getByRole('article')).toHaveTextContent('designed around all of its attacks');
    const namesIn = (title: string) =>
      within(screen.getByRole('list', { name: title }))
        .getAllByRole('checkbox')
        .map((box) => box.closest('li')!.querySelector('label')!.textContent);
    expect(namesIn('Boss attacks')).toEqual(['Crush', 'Shockwave', 'Ambush', 'Inferno', 'Venom']);
    expect(namesIn('Movement mechanics')).toEqual(['Rift', 'Eruption']);
  });

  it('switches a whole category from its heading, and shows when only some is on', () => {
    render(<GameScreen controller={controllerWith([firstBoss])} />);
    openTab();
    const all = screen.getByRole('checkbox', { name: 'All boss attacks' });
    const crush = screen.getByRole('checkbox', { name: 'Crush' });

    fireEvent.click(crush);
    expect(all).toBePartiallyChecked();

    fireEvent.click(all);
    expect(crush).toBeChecked();

    fireEvent.click(all);
    expect(crush).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Venom' })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Rift' })).toBeChecked();
  });

  it('folds a category away and brings it back', () => {
    render(<GameScreen controller={controllerWith([firstBoss])} />);
    openTab();
    click('Boss attacks');
    expect(screen.queryByRole('checkbox', { name: 'Crush' })).not.toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Rift' })).toBeInTheDocument();

    click('Boss attacks');
    expect(screen.getByRole('checkbox', { name: 'Crush' })).toBeInTheDocument();
  });

  it('greys out and folds the movement mechanics with the grid off', () => {
    const controller = controllerWith([firstBoss]);
    controller.setGrid('off');
    render(<GameScreen controller={controller} />);
    openTab();

    expect(screen.getByRole('button', { name: 'Movement mechanics' })).toBeDisabled();
    expect(screen.getByText('(grid disabled)')).toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: /^Rift/ })).not.toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Crush' })).toBeChecked();
  });

  it('goes to another boss, with its own attacks, and remembers it', () => {
    const chosen = createMemoryBossStore();
    render(<GameScreen controller={controllerWith([firstBoss, testBoss], undefined, chosen)} />);
    openTab();
    click('Next boss');

    expect(screen.getByRole('article', { name: 'Test boss' })).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Stomp' })).toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: 'Crush' })).not.toBeInTheDocument();
    expect(chosen.load()).toBe('testBoss');
  });

  it('keeps what was switched off on one boss while another is changed', () => {
    const switches = createMemorySwitchStore();
    render(<GameScreen controller={controllerWith([firstBoss, testBoss], switches)} />);
    openTab();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Crush' }));
    click('Next boss');
    fireEvent.click(screen.getByRole('checkbox', { name: 'Stomp' }));

    expect(switches.load()).toEqual(['crush', 'testStomp']);
    click('Previous boss');
    expect(screen.getByRole('checkbox', { name: 'Crush' })).not.toBeChecked();
  });
});
