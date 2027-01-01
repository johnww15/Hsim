import { parseEncounter } from '@/rules/fight/schema';
import { groupFight, groupUnits } from '@/content/bosses/group';
import { mechanics } from './mechanics';

/** On its card and its health bar. */
export const WARDEN_NAME = 'The Warden';

/** Placeholder numbers, to be tuned by playing. */
export const firstFight = parseEncounter({
  ...groupFight,
  enrage: { afterMs: 75_000, damageMultiplier: 3 },
  units: [...groupUnits, { id: 'boss', name: WARDEN_NAME, team: 'enemy', maxHealth: 72000 }],
  mechanics,
});
