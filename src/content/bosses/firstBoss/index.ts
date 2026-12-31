import { parseEncounter } from '../../../rules/fight/schema';
import { classic } from '../../classes/classic/classic';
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
      maxHealth: 10000,
    },
    { id: 'archer', name: 'Archer', team: 'group', role: 'ranged', maxHealth: 6000 },
    { id: 'mage', name: 'Mage', team: 'group', role: 'ranged', maxHealth: 6000 },
    { id: 'rogue', name: 'Rogue', team: 'group', role: 'melee', maxHealth: 6000 },
    {
      id: 'healer',
      name: 'You',
      team: 'group',
      role: 'healer',
      maxHealth: 6000,
      resources: { mana: { max: 800, perSecond: 15 } },
    },
    { id: 'boss', name: 'Boss', team: 'enemy', maxHealth: 72000 },
  ],
  abilities: classic.abilities,
  mechanics,
});
