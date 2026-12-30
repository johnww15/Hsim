import { parseEncounter } from '../../../rules/fight/schema';
import { baseHealer } from '../../classes/baseHealer/baseHealer';
import { mechanics } from './mechanics';

/** Placeholder numbers, to be tuned by playing. */
export const firstFight = parseEncounter({
  gcdMs: 1500,
  queueWindowMs: 300,
  healerId: 'healer',
  mustSurvive: ['tank', 'healer'],
  enrage: { afterMs: 75_000, damageMultiplier: 3 },
  units: [
    {
      id: 'tank',
      name: 'Tank',
      team: 'group',
      role: 'tank',
      maxHealth: 1000,
    },
    { id: 'archer', name: 'Archer', team: 'group', role: 'ranged', maxHealth: 600 },
    { id: 'mage', name: 'Mage', team: 'group', role: 'ranged', maxHealth: 600 },
    { id: 'rogue', name: 'Rogue', team: 'group', role: 'melee', maxHealth: 600 },
    {
      id: 'healer',
      name: 'You',
      team: 'group',
      role: 'healer',
      maxHealth: 600,
      resources: { mana: { max: 800, perSecond: 15 } },
    },
    { id: 'boss', name: 'Boss', team: 'enemy', maxHealth: 7200 },
  ],
  abilities: baseHealer.abilities,
  mechanics,
});
