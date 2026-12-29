import { isAlive, type Unit } from '../../entities';

export interface HealingResult {
  effective: number;
  overheal: number;
}

/** Restores health up to the maximum. The dead cannot be healed. */
export function applyHealing(target: Unit, amount: number): HealingResult {
  if (!isAlive(target)) {
    return { effective: 0, overheal: 0 };
  }
  const effective = Math.min(amount, target.maxHealth - target.health);
  target.health += effective;
  return { effective, overheal: amount - effective };
}
