import { isAlive, type Unit } from '../../entities';

export interface DamageResult {
  amount: number;
  killed: boolean;
}

/** Removes health. `amount` in the result excludes damage beyond zero health. */
export function applyDamage(target: Unit, amount: number): DamageResult {
  if (!isAlive(target)) {
    return { amount: 0, killed: false };
  }
  const taken = Math.min(amount, target.health);
  target.health -= taken;
  return { amount: taken, killed: !isAlive(target) };
}
