import type { StatusEffect } from '../../entities';

/** How each kind of status effect behaves and should be shown. */
export const STATUS_KINDS: Record<
  StatusEffect['kind'],
  {
    /** Takes damage in place of health, and is drawn on the health bar. */
    absorbs: boolean;
    /** Marked on the frame as something the healer has to deal with. */
    harmful: boolean;
  }
> = {
  shield: { absorbs: true, harmful: false },
  /** Spreads the holder's next heal over time to more allies. */
  spread: { absorbs: false, harmful: false },
  healOverTime: { absorbs: false, harmful: false },
  damageOverTime: { absorbs: false, harmful: true },
  buff: { absorbs: false, harmful: false },
  debuff: { absorbs: false, harmful: true },
};
