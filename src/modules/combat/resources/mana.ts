import { z } from 'zod';
import { recordChange, type ResourceDefinition } from './resource';

/** Spent to cast, and coming back over time. */
export const mana: ResourceDefinition = {
  name: 'Mana',
  settings: z.strictObject({ max: z.int().positive(), perSecond: z.int().nonnegative() }),
  start: (settings) => settings.max!,
  isShort: (unit, cost) => unit.resources.mana!.amount < cost,
  pay: (_context, unit, cost) => {
    unit.resources.mana!.amount -= cost;
  },
  restore: (context, unit, amount, effectId) => {
    const held = unit.resources.mana!;
    const restored = Math.min(amount, held.settings.max! - held.amount);
    if (restored > 0) {
      held.amount += restored;
      recordChange(context, unit, 'mana', effectId, restored);
    }
  },
  describeRestore: (howMuch) => `Restores ${howMuch} mana`,
  everySecond: (_context, unit) => {
    const held = unit.resources.mana!;
    held.amount = Math.min(held.settings.max!, held.amount + held.settings.perSecond!);
  },
  meter: (unit) => ({
    value: unit.resources.mana!.amount,
    max: unit.resources.mana!.settings.max!,
  }),
};
