import type { StatusEffect } from '@/rules/units';

/** How each kind of status effect behaves and should be shown. */
export const STATUS_KINDS: Record<
  StatusEffect['kind'],
  {
    /** Takes damage in place of health, and is drawn on the health bar. */
    absorbs: boolean;
    /** Marked on the frame as something the healer has to deal with. */
    harmful: boolean;
    /** A buff for the holder's own casting, shown apart from what is healing or harming them. */
    casting?: boolean;
  }
> = {
  shield: { absorbs: true, harmful: false },
  /** Spreads the holder's next heal over time to more allies. */
  spread: { absorbs: false, harmful: false, casting: true },
  healOverTime: { absorbs: false, harmful: false },
  /** Changes the holder's next spell. */
  weave: { absorbs: false, harmful: false, casting: true },
  /** Heals the holder when they take damage. */
  charge: { absorbs: false, harmful: false },
  damageOverTime: { absorbs: false, harmful: true },
  /** Swallows healing until that much has been spent on it. A shield does nothing to it. */
  healAbsorb: { absorbs: false, harmful: true },
  buff: { absorbs: false, harmful: false },
  debuff: { absorbs: false, harmful: true },
};
