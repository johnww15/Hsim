import { parseEncounter } from '@/rules/fight/schema';
import { groupFight, groupUnits } from '@/content/bosses/group';
import { mechanics } from './mechanics';

/** On its card and its health bar. */
export const BELLKEEPER_NAME = 'The Bellkeeper';

/** Placeholder numbers, to be tuned by playing. */
export const bellkeeperFight = parseEncounter({
  ...groupFight,
  // After the third Great Toll.
  enrage: { afterMs: 140_000, damageMultiplier: 3 },
  units: [...groupUnits, { id: 'boss', name: BELLKEEPER_NAME, team: 'enemy', maxHealth: 144000 }],
  mechanics,
});
