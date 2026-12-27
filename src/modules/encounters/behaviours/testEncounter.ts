import type { Encounter } from '../definitions/schema';

/** A small fight for tests: a tank and a healer against one boss. */
export const testEncounter: Encounter = {
  gcdMs: 1500,
  queueWindowMs: 300,
  healerId: 'healer',
  mustSurvive: ['tank', 'healer'],
  units: [
    { id: 'tank', name: 'Tank', team: 'party', maxHealth: 1000, maxMana: 0, manaPerSecond: 0 },
    { id: 'healer', name: 'Healer', team: 'party', maxHealth: 500, maxMana: 300, manaPerSecond: 0 },
    { id: 'boss', name: 'Boss', team: 'enemy', maxHealth: 2000, maxMana: 0, manaPerSecond: 0 },
  ],
  abilities: [
    {
      id: 'heal',
      name: 'Heal',
      target: 'ally',
      manaCost: 100,
      castMs: 2000,
      cooldownMs: 0,
      effects: [{ type: 'heal', amount: 300 }],
    },
    {
      id: 'quick',
      name: 'Quick Heal',
      target: 'ally',
      manaCost: 50,
      castMs: 0,
      cooldownMs: 0,
      effects: [{ type: 'heal', amount: 100 }],
    },
  ],
  attacks: [
    { sourceId: 'boss', targetId: 'tank', everyMs: 1000, amount: 200 },
    { sourceId: 'tank', targetId: 'boss', everyMs: 1000, amount: 100 },
  ],
};
