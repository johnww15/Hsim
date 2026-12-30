import { z } from 'zod';
import { loseHealth } from '../resolve';
import { recordChange, type ResourceDefinition } from './resource';

/** Names the health a debt takes, apart from any ability. */
export const DEBT_ID = 'debt';

/** Health owed: run up by casting, and taken a little at a time until paid off. */
export const debt: ResourceDefinition = {
  name: 'Debt',
  /** The share of the debt taken from health each second. */
  settings: z.strictObject({ drain: z.number().positive().max(1) }),
  start: () => 0,
  // A debt can always be run up.
  pay: (context, unit, cost, abilityId) => {
    unit.resources.debt!.amount += cost;
    recordChange(context, unit, 'debt', abilityId, cost);
  },
  restore: (context, unit, amount, effectId) => {
    const held = unit.resources.debt!;
    const paid = Math.min(amount, held.amount);
    if (paid > 0) {
      held.amount -= paid;
      recordChange(context, unit, 'debt', effectId, -paid);
    }
  },
  describeRestore: (howMuch) => `Pays off ${howMuch} of your debt`,
  everySecond: (context, unit) => {
    const held = unit.resources.debt!;
    if (held.amount === 0) {
      return;
    }
    // Rounded up, so a small debt still ends.
    const due = Math.min(held.amount, Math.ceil(held.amount * held.settings.drain!));
    held.amount -= due;
    loseHealth(context, unit.id, due, DEBT_ID);
  },
  // Measured against health, which is what it will come out of.
  meter: (unit) => {
    const owed = unit.resources.debt!.amount;
    return { value: owed, max: unit.maxHealth, text: `${Math.ceil(owed)} owed` };
  },
};
