import { MECHANIC_THREATS, type MechanicThreat } from '@/rules/fight';

/**
 * Every boss is rated on each threat, from 0, none of it, to METER_MAX, where lower is easier. A
 * new meter is a threat in `rules/fight/mechanics/mechanicThreats.ts` and its name here.
 */
const TITLES: Record<MechanicThreat, string> = {
  tank: 'Tank damage',
  steady: 'Steady damage',
  burst: 'Burst damage',
  absorb: 'Healing absorb',
  dispelling: 'Dispelling',
  movement: 'Movement',
  randomness: 'Randomness',
};

/** In the order shown. */
export const BOSS_METERS = MECHANIC_THREATS.map((id) => ({ id, title: TITLES[id] }));

export const METER_MAX = 10;
