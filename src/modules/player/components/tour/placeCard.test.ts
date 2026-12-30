import { describe, expect, it } from 'vitest';
import { litRound, placeCard } from './placeCard';

const screen = { width: 1000, height: 600 };
const card = { width: 300, height: 200 };
const box = (left: number, top: number, width = 100, height = 40) => ({
  left,
  top,
  width,
  height,
});

describe('tour card', () => {
  it('sits in the middle with nothing to point at', () => {
    expect(placeCard(null, card, screen)).toEqual({ left: 350, top: 200 });
  });

  it('goes below its target, or above one near the bottom', () => {
    expect(placeCard(box(450, 100), card, screen)).toMatchObject({ top: 154, side: 'top' });
    expect(placeCard(box(450, 500), card, screen)).toMatchObject({ top: 286, side: 'bottom' });
  });

  it('stays on the screen, still pointing at a target in a corner', () => {
    expect(placeCard(box(0, 0, 40), card, screen)).toMatchObject({ left: 8, along: 16 });
  });

  it('lights round a target without leaving the screen', () => {
    expect(litRound(box(450, 100), screen)).toEqual(box(446, 96, 108, 48));
    expect(litRound(box(0, 580), screen)).toEqual(box(0, 576, 104, 24));
    expect(litRound(box(1200, 100), screen)).toMatchObject({ width: 0 });
  });

  it('goes beside a tall target', () => {
    expect(placeCard(box(100, 50, 200, 500), card, screen)).toMatchObject({ side: 'left' });
    expect(placeCard(box(700, 50, 200, 500), card, screen)).toMatchObject({ side: 'right' });
  });
});
