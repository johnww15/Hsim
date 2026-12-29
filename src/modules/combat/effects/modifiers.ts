import type { Modifier, ModifiableStat, Unit } from '../../entities';

export const MODIFIABLE_STATS = [
  'damageDealt',
  'damageTaken',
  'healingReceived',
] as const satisfies readonly ModifiableStat[];

/** Bad for whoever holds it: taking more, or dealing or receiving less. */
export function isHarmful({ stat, multiplier }: Modifier): boolean {
  return stat === 'damageTaken' ? multiplier > 1 : multiplier < 1;
}

/** An amount after every modifier the unit holds for this stat. They multiply. */
export function modified(amount: number, unit: Unit | undefined, stat: ModifiableStat): number {
  let factor = 1;
  for (const { modifier } of unit?.effects ?? []) {
    if (modifier?.stat === stat) {
      factor *= modifier.multiplier;
    }
  }
  // Health is counted in whole points.
  return factor === 1 ? amount : Math.round(amount * factor);
}
