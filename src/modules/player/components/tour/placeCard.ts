/** A box on the screen, in pixels. */
export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

type Size = Pick<Box, 'width' | 'height'>;

export interface Placement {
  left: number;
  top: number;
  /** Which edge of the card faces the target, for its pointer. */
  side?: 'top' | 'bottom' | 'left' | 'right';
  /** How far along that edge the pointer sits. */
  along?: number;
}

const GAP = 14;
const EDGE = 8;

/** Room left round a target inside the lit area. */
const MARGIN = 4;

/** The area lit round a target, kept on the screen so its whole edge shows. */
export function litRound(target: Box, screen: Size): Box {
  const left = Math.max(target.left - MARGIN, 0);
  const top = Math.max(target.top - MARGIN, 0);
  return {
    left,
    top,
    // Nothing, not less, for a target scrolled right off the screen.
    width: Math.max(Math.min(target.left + target.width + MARGIN, screen.width) - left, 0),
    height: Math.max(Math.min(target.top + target.height + MARGIN, screen.height) - top, 0),
  };
}

const within = (value: number, low: number, high: number) =>
  Math.min(Math.max(value, low), Math.max(low, high));

/** Below the target if it fits, then above, then to a side. */
export function placeCard(target: Box | null, card: Size, screen: Size): Placement {
  const centred = {
    left: (screen.width - card.width) / 2,
    top: (screen.height - card.height) / 2,
  };
  if (!target) {
    return centred;
  }
  const midX = target.left + target.width / 2;
  const midY = target.top + target.height / 2;
  const left = within(midX - card.width / 2, EDGE, screen.width - card.width - EDGE);
  const top = within(midY - card.height / 2, EDGE, screen.height - card.height - EDGE);
  const acrossTop = { left, along: within(midX - left, 16, card.width - 16) };
  const downSide = { top, along: within(midY - top, 16, card.height - 16) };

  const below = target.top + target.height + GAP;
  if (below + card.height <= screen.height - EDGE) {
    return { ...acrossTop, top: below, side: 'top' };
  }
  const above = target.top - GAP - card.height;
  if (above >= EDGE) {
    return { ...acrossTop, top: above, side: 'bottom' };
  }
  const right = target.left + target.width + GAP;
  if (right + card.width <= screen.width - EDGE) {
    return { ...downSide, left: right, side: 'left' };
  }
  const before = target.left - GAP - card.width;
  if (before >= EDGE) {
    return { ...downSide, left: before, side: 'right' };
  }
  // No room beside it, so the card lies over its lower part.
  return { left, top: screen.height - card.height - EDGE };
}
