import type { CSSProperties } from 'react';
import type { StatusEffect } from '../../entities';

interface EffectSquareProps {
  effect: StatusEffect;
  name: string;
  /** Simulation time, to work out how much of the effect has passed. */
  now: number;
}

/** One effect on a party frame, losing its colour clockwise as its time runs out. */
export function EffectSquare({ effect, name, now }: EffectSquareProps) {
  const left = effect.expiresAt - now;
  const lasting = effect.durationMs === Infinity;
  const elapsed = lasting ? 0 : 1 - left / effect.durationMs;
  const label = lasting ? name : `${name} ${Math.ceil(left / 1000)}s`;

  return (
    <span
      className={`effect-square effect-${effect.kind}`}
      role="img"
      aria-label={label}
      title={label}
      style={{ '--elapsed': `${elapsed * 360}deg` } as CSSProperties}
    />
  );
}
