import { parseEncounter } from './schema';

/** Placeholder numbers, to be tuned by playing. */
export const firstFight = parseEncounter({
  gcdMs: 1500,
  queueWindowMs: 300,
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
      description: 'A slow, efficient heal. Your mainstay for steady damage.',
      target: 'ally',
      manaCost: 50,
      castMs: 2500,
      cooldownMs: 0,
      effects: [{ type: 'heal', amount: 300 }],
    },
    {
      id: 'quickHeal',
      name: 'Quick Heal',
      description: 'A faster heal that costs more. Use it when someone is in danger.',
      target: 'ally',
      manaCost: 80,
      castMs: 1500,
      cooldownMs: 0,
      effects: [{ type: 'heal', amount: 200 }],
    },
    {
      id: 'mend',
      name: 'Mend',
      description: 'An instant heal. Save it for moments when you cannot wait.',
      target: 'ally',
      manaCost: 40,
      castMs: 0,
      cooldownMs: 8000,
      effects: [{ type: 'heal', amount: 150 }],
    },
  ],
  attacks: [
    { sourceId: 'boss', targetId: 'tank', everyMs: 1500, amount: 150 },
    { sourceId: 'tank', targetId: 'boss', everyMs: 1000, amount: 60 },
  ],
});
