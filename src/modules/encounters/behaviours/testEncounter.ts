import type { Encounter } from '../definitions/schema';

/** Damage from one unit to another at a steady interval. */
export function strike(sourceId: string, targetId: string, everyMs: number, amount: number) {
  return {
    id: `${sourceId}-${targetId}-${everyMs}`,
    name: 'Strike',
    sourceId,
    targetIds: [targetId],
    pick: 'all' as const,
    firstMs: everyMs,
    everyMs,
    steady: true,
    effects: [{ type: 'damage' as const, amount }],
  };
}

/** A small fight for tests: a tank and a healer against one boss. */
export const testEncounter: Encounter = {
  gcdMs: 1500,
  queueWindowMs: 300,
  gridSize: 3,
  healerId: 'healer',
  mustSurvive: ['tank', 'healer'],
  units: [
    { id: 'tank', name: 'Tank', team: 'party', maxHealth: 1000 },
    {
      id: 'healer',
      name: 'Healer',
      team: 'party',
      maxHealth: 500,
      resources: { mana: { max: 300, perSecond: 0 } },
    },
    { id: 'boss', name: 'Boss', team: 'enemy', maxHealth: 2000 },
  ],
  abilities: [
    {
      id: 'heal',
      name: 'Heal',
      target: 'ally',
      cost: { mana: 100 },
      castMs: 2000,
      cooldownMs: 0,
      effects: [{ type: 'heal', amount: 300 }],
    },
    {
      id: 'quick',
      name: 'Quick Heal',
      target: 'ally',
      cost: { mana: 50 },
      castMs: 0,
      cooldownMs: 0,
      effects: [{ type: 'heal', amount: 100 }],
    },
  ],
  mechanics: [strike('boss', 'tank', 1000, 200), strike('tank', 'boss', 1000, 100)],
};
