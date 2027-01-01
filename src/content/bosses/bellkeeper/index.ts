import { parseEncounter } from '../../../rules/fight/schema';
import { groupFight, groupUnits } from '../group';
import { mechanics } from './mechanics';

/** Placeholder numbers, to be tuned by playing. */
export const bellkeeperFight = parseEncounter({
  ...groupFight,
  // After the third Great Toll.
  enrage: { afterMs: 140_000, damageMultiplier: 3 },
  units: [...groupUnits, { id: 'boss', name: 'Boss', team: 'enemy', maxHealth: 144000 }],
  mechanics,
});
