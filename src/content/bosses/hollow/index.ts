import { parseEncounter } from '@/rules/fight/schema';
import { groupFight, groupUnits } from '@/content/bosses/group';
import { mechanics } from './mechanics';

/** On its card and its health bar. */
export const HOLLOW_NAME = 'The Hollow';

/** Placeholder numbers, to be tuned by playing. */
export const hollowFight = parseEncounter({
  ...groupFight,
  enrage: { afterMs: 100_000, damageMultiplier: 3 },
  units: [...groupUnits, { id: 'boss', name: HOLLOW_NAME, team: 'enemy', maxHealth: 96000 }],
  mechanics,
});
