import { parseEncounter } from '../schema';
import { baseHealer } from '../classes/baseHealer';
import { guide } from './guide';
import { mechanics } from './mechanics';

/** Placeholder numbers, to be tuned by playing. */
export const firstFight = parseEncounter({
  gcdMs: 1500,
  queueWindowMs: 300,
  healerId: 'healer',
  mustSurvive: ['tank', 'healer'],
  enrage: { afterMs: 75_000, damageMultiplier: 3 },
  guide,
  units: [
    {
      id: 'tank',
      name: 'Tank',
      team: 'party',
      role: 'tank',
      maxHealth: 1000,
      maxMana: 0,
      manaPerSecond: 0,
    },
    { id: 'archer', name: 'Archer', team: 'party', maxHealth: 600, maxMana: 0, manaPerSecond: 0 },
    { id: 'mage', name: 'Mage', team: 'party', maxHealth: 600, maxMana: 0, manaPerSecond: 0 },
    { id: 'rogue', name: 'Rogue', team: 'party', maxHealth: 600, maxMana: 0, manaPerSecond: 0 },
    { id: 'healer', name: 'You', team: 'party', maxHealth: 600, maxMana: 800, manaPerSecond: 15 },
    { id: 'boss', name: 'Boss', team: 'enemy', maxHealth: 7200, maxMana: 0, manaPerSecond: 0 },
  ],
  abilities: baseHealer.abilities,
  mechanics,
});
