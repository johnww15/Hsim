import { everyone, groupAttacks, hit } from '@/content/bosses/group';

/** Each attack comes round this often, the absorbs leaving time to clear them. */
const CYCLE_MS = 30_000;

const absorb = (amount: number) => [{ type: 'healAbsorb' as const, amount }];

const steady = [
  {
    id: 'hollowMelee',
    threats: ['tank' as const],
    name: 'Melee',
    steady: true,
    sourceId: 'boss',
    targetIds: ['tank'],
    pick: 'all' as const,
    firstMs: 2000,
    everyMs: 2000,
    effects: hit(300),
  },
  ...groupAttacks,
];

const attack = {
  switchable: true,
  sourceId: 'boss',
  everyMs: CYCLE_MS,
  pick: 'all' as const,
};

/** In the order they first happen. */
const attacks = [
  {
    ...attack,
    id: 'withering',
    severity: 'medium' as const,
    threats: ['absorb' as const],
    name: 'Withering',
    description: 'Medium healing absorb on the whole group',
    firstMs: 6000,
    targetIds: everyone,
    effects: absorb(1500),
  },
  {
    ...attack,
    id: 'gnaw',
    severity: 'medium' as const,
    threats: ['tank' as const, 'absorb' as const],
    name: 'Gnaw',
    description: 'Medium hit and healing absorb on the tank',
    firstMs: 12_000,
    everyMs: 15_000,
    targetIds: ['tank'],
    effects: [...hit(3500), ...absorb(1200)],
  },
  {
    ...attack,
    id: 'collapse',
    severity: 'medium' as const,
    threats: ['burst' as const],
    name: 'Collapse',
    description: 'Medium group-wide hit, some time after Withering',
    firstMs: 18_000,
    targetIds: everyone,
    effects: hit(2700),
  },
  {
    ...attack,
    id: 'devour',
    severity: 'hard' as const,
    threats: ['absorb' as const, 'randomness' as const],
    name: 'Devour',
    description: 'Hard healing absorb on a random non-tank ally',
    firstMs: 24_000,
    targetIds: ['archer', 'mage', 'rogue', 'healer'],
    pick: 'randomNoRepeat' as const,
    effects: absorb(3500),
  },
  {
    ...attack,
    id: 'voidPool',
    severity: 'medium' as const,
    threats: ['movement' as const],
    name: 'Void Pool',
    description: 'Red pool: move out, or take a medium hit',
    firstMs: 29_000,
    targetIds: ['healer'],
    pool: { kind: 'avoid' as const, warnMs: 4000, squares: 3 },
    effects: hit(2000),
  },
];

/** The order matters: things due at the same moment happen in this order. */
export const mechanics = [...steady, ...attacks];
