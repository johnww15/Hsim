import { classic } from '@/content/classes/classic/classic';

/** The group every boss is fought with, and what they do to it. Placeholder numbers. */
export const groupUnits = [
  { id: 'tank', name: 'Tank', team: 'group' as const, role: 'tank' as const, maxHealth: 10000 },
  {
    id: 'archer',
    name: 'Archer',
    team: 'group' as const,
    role: 'ranged' as const,
    maxHealth: 6000,
  },
  { id: 'mage', name: 'Mage', team: 'group' as const, role: 'ranged' as const, maxHealth: 6000 },
  { id: 'rogue', name: 'Rogue', team: 'group' as const, role: 'melee' as const, maxHealth: 6000 },
  {
    id: 'healer',
    name: 'You',
    team: 'group' as const,
    role: 'healer' as const,
    maxHealth: 6000,
    resources: { mana: { max: 800, perSecond: 15 } },
  },
];

export const everyone = groupUnits.map((unit) => unit.id);

/** What every fight starts from. A boss adds its own unit, attacks and enrage. */
export const groupFight = {
  gcdMs: 1500,
  queueWindowMs: 300,
  healerId: 'healer',
  mustSurvive: ['tank', 'healer'],
  abilities: classic.abilities,
};

export const hit = (amount: number) => [{ type: 'damage' as const, amount }];

const attacker = (sourceId: string, name: string) => ({
  id: `${sourceId}Attack`,
  name,
  steady: true,
  sourceId,
  targetIds: ['boss'],
  pick: 'all' as const,
  firstMs: 1000,
  everyMs: 1000,
  effects: hit(300),
});

export const groupAttacks = [
  attacker('tank', 'Tank attacks'),
  attacker('archer', 'Archer attacks'),
  attacker('mage', 'Mage attacks'),
  attacker('rogue', 'Rogue attacks'),
];
