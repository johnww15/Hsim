import { describe, expect, it } from 'vitest';
import { feedDistances, SPACING } from './feedDistances';

describe('cast feed', () => {
  it('shows only the presses made so far, the newest nearest where they come in', () => {
    expect(feedDistances([0, 3000, 9000], 4000)).toEqual([160, 40]);
  });

  it('keeps quick presses side by side, and a pause as a gap', () => {
    const [first, second, third] = feedDistances([0, 100, 5100], 5100);

    expect(third).toBe(0);
    expect(second).toBe(200);
    expect(first).toBe(200 + SPACING);
  });

  it('pushes the older ones along when another press comes quickly', () => {
    const before = feedDistances([0, 100], 50)[0]!;
    const after = feedDistances([0, 100], 100)[0]!;

    expect(before).toBeLessThan(SPACING);
    expect(after).toBe(SPACING);
  });
});
