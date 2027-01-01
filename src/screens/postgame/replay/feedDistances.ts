const PX_PER_SECOND = 40;
/** The least room from one press to the next, so their icons sit side by side. */
export const SPACING = 48;

/**
 * How far each press made so far has travelled from where presses come in,
 * given their times oldest first. The newest moves with the clock. Each older
 * one trails the next by the time between them, or by the width of an icon when
 * that was too short, so a quick press pushes the others along.
 */
export function feedDistances(times: readonly number[], now: number): number[] {
  const px = (ms: number) => (ms / 1000) * PX_PER_SECOND;
  const made = times.filter((time) => time <= now);
  const distances = made.map(() => 0);
  for (let i = made.length - 1; i >= 0; i--) {
    distances[i] =
      i === made.length - 1
        ? px(now - made[i]!)
        : distances[i + 1]! + Math.max(px(made[i + 1]! - made[i]!), SPACING);
  }
  return distances;
}
