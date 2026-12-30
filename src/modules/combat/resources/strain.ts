import { z } from 'zod';
import { loseHealth } from '../resolve';
import { recordChange, type ResourceDefinition } from './resource';

/** Names the health strain takes, apart from any ability. */
export const STRAIN_ID = 'strain';

/** Built up by casting, and taken from health a little at a time until eased. */
export const strain: ResourceDefinition = {
  name: 'Strain',
  /** The share of the strain taken from health each second. */
  settings: z.strictObject({ drain: z.number().positive().max(1) }),
  start: () => 0,
  // There is no limit to it.
  pay: (context, unit, cost, abilityId) => {
    unit.resources.strain!.amount += cost;
    recordChange(context, unit, 'strain', abilityId, cost);
  },
  restore: (context, unit, amount, effectId) => {
    const held = unit.resources.strain!;
    const eased = Math.min(amount, held.amount);
    if (eased > 0) {
      held.amount -= eased;
      recordChange(context, unit, 'strain', effectId, -eased);
    }
  },
  describeRestore: (howMuch) => `Eases ${howMuch} of your strain`,
  everySecond: (context, unit) => {
    const held = unit.resources.strain!;
    if (held.amount === 0) {
      return;
    }
    // Rounded up, so a little strain still ends.
    const due = Math.min(held.amount, Math.ceil(held.amount * held.settings.drain!));
    held.amount -= due;
    loseHealth(context, unit.id, due, STRAIN_ID);
  },
  // Measured against health, which is what it will come out of.
  meter: (unit) => {
    const level = unit.resources.strain!.amount;
    return { value: level, max: unit.maxHealth, text: `${Math.ceil(level)} strain` };
  },
};
