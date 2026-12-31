// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { HEALER_CLASSES } from '../../content';
import { AbilityTooltip } from './AbilityTooltip';

const classOf = (id: string) => HEALER_CLASSES.find((profile) => profile.id === id)!;

function show(classId: string, abilityId: string) {
  const { abilities, looks } = classOf(classId);
  const ability = abilities.find((each) => each.id === abilityId)!;
  render(
    <AbilityTooltip
      ability={ability}
      look={looks[abilityId]}
      abilities={abilities}
    />,
  );
  return ability;
}

const shift = (down: boolean) =>
  act(() => {
    fireEvent[down ? 'keyDown' : 'keyUp'](window, { key: 'Shift', shiftKey: down });
  });

describe('ability tooltip', () => {
  afterEach(() => shift(false));

  it('keeps a weaver spell short until Shift is held', () => {
    const { tip } = show('weaver', 'reinforce');
    expect(screen.getByText('Next heal +40% more effective')).toBeInTheDocument();
    expect(screen.getByText('Hold Shift for details')).toBeInTheDocument();
    expect(screen.queryByText(tip!)).not.toBeInTheDocument();

    shift(true);
    // The weave line stays as it was; the list below it has the detail.
    expect(screen.getByText('Next heal +40% more effective')).toBeInTheDocument();
    expect(screen.getByText(tip!)).toBeInTheDocument();
    expect(screen.queryByText('Hold Shift for details')).not.toBeInTheDocument();

    shift(false);
    expect(screen.queryByText(tip!)).not.toBeInTheDocument();
  });

  it.each([
    [
      'lifethread',
      ['Nothing', '120% over 5 s', '120% over 5 s', 'Nothing', '120% over 5 s', '+20%'],
    ],
    ['quickstitch', ['Nothing', 'Nothing', '1.25 s cast', 'Nothing', '1.5 s cast', '3 s channel']],
    ['reinforce', ['+40%', 'Heals 280', 'Nothing', '+40% a jump', '189 each', '76 each tick']],
    ['mendwoven', ['shield', 'shield', 'shield', 'Nothing', 'shield', 'shield']],
    [
      'threadburst',
      [
        '+2 additional targets',
        'Nothing',
        'Nothing',
        '+2 additional targets',
        'Nothing',
        'Nothing',
      ],
    ],
  ])('says what the weave from %s does to each spell', (abilityId, gains) => {
    show('weaver', abilityId);
    shift(true);
    const rows = screen.getByLabelText('Effect on next spell').querySelectorAll('dd');
    expect(rows).toHaveLength(gains.length);
    rows.forEach((row, index) => {
      expect(row).toHaveTextContent(gains[index]!);
    });
  });

  it('lists no weave effects for a spell that leaves no weave', () => {
    show('weaver', 'grandTapestry');
    shift(true);
    expect(screen.queryByLabelText('Effect on next spell')).not.toBeInTheDocument();
  });

  it('draws a line for Shift, even with nothing more to say', () => {
    const { abilities } = classOf('classic');
    show('classic', abilities[0]!.id);
    expect(screen.queryByRole('separator')).not.toBeInTheDocument();
    shift(true);
    expect(screen.getByRole('separator')).toBeInTheDocument();
  });

  it('leaves the other classes as they were', () => {
    const { abilities } = classOf('classic');
    const { tip } = show('classic', abilities[0]!.id);
    expect(screen.getByText(tip!)).toBeInTheDocument();
    expect(screen.queryByText('Hold Shift for details')).not.toBeInTheDocument();
  });
});
