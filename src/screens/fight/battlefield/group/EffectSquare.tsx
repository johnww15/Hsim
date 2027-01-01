import type { CSSProperties } from 'react';
import { STATUS_KINDS } from '../../../../rules/combat';
import type { Look } from '../../../../content';
import type { StatusEffect } from '../../../../rules/units';
import { AbilityIcon } from '../../../shared/icons/AbilityIcon';

interface EffectSquareProps {
  effect: StatusEffect;
  name: string;
  /** Simulation time, to work out how much of the effect has passed. */
  now: number;
  /** The colour and icon of the ability that left it, if the class has that ability. */
  look: Look | undefined;
}

/** One effect on a group frame, losing its colour clockwise as its time runs out. */
export function EffectSquare({ effect, name, now, look }: EffectSquareProps) {
  const left = effect.expiresAt - now;
  const lasting = effect.durationMs === Infinity;
  const elapsed = lasting ? 0 : 1 - left / effect.durationMs;
  const label = lasting ? name : `${name} ${Math.ceil(left / 1000)}s`;

  const side = STATUS_KINDS[effect.kind].harmful ? 'harmful' : 'helpful';

  return (
    <span
      className={`effect-square effect-${side} effect-${effect.kind}${look ? ` tone-${look.tone}` : ''}`}
      role="img"
      aria-label={label}
      title={label}
      style={{ '--elapsed': `${elapsed * 360}deg` } as CSSProperties}
    >
      {look && <AbilityIcon icon={look.icon} />}
    </span>
  );
}
