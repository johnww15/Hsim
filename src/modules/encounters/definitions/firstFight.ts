import { parseEncounter } from './schema';

/** Placeholder numbers, to be tuned by playing. */
export const firstFight = parseEncounter({
  gcdMs: 1500,
  healerId: 'healer',
  mustSurvive: ['tank', 'healer'],
  units: [
    { id: 'tank', name: 'Tank', team: 'party', maxHealth: 1000, maxMana: 0, manaPerSecond: 0 },
    { id: 'healer', name: 'You', team: 'party', maxHealth: 600, maxMana: 500, manaPerSecond: 8 },
    { id: 'boss', name: 'Boss', team: 'enemy', maxHealth: 3600, maxMana: 0, manaPerSecond: 0 },
  ],
  abilities: [
    {
      id: 'heal',
      name: 'Heal',
      target: 'ally',
      manaCost: 50,
      castMs: 2500,
      effects: [{ type: 'heal', amount: 300 }],
    },
  ],
  attacks: [
    { sourceId: 'boss', targetId: 'tank', everyMs: 1500, amount: 150 },
    { sourceId: 'tank', targetId: 'boss', everyMs: 1000, amount: 60 },
  ],
});
