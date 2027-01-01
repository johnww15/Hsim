import { everyone, groupAttacks, hit } from '@/content/bosses/group';

/** The whole fight repeats this long after it starts, always in the same order. */
const CYCLE_MS = 60_000;

/** Kept light, so that the tolls are what matter. */
const steady = [
  {
    id: 'bellkeeperMelee',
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

const toll = {
  switchable: true,
  sourceId: 'boss',
  everyMs: CYCLE_MS,
  pick: 'all' as const,
};

/** In the order they first happen. */
const attacks = [
  {
    ...toll,
    id: 'greatToll',
    severity: 'hard' as const,
    threats: ['burst' as const],
    name: 'Great Toll',
    description: 'Hard group-wide instant damage',
    firstMs: 10_000,
    targetIds: everyone,
    effects: hit(4500),
  },
  {
    ...toll,
    id: 'aftershock',
    severity: 'medium' as const,
    threats: ['burst' as const],
    name: 'Aftershock',
    description: 'Medium group-wide hit just after Great Toll',
    firstMs: 12_500,
    targetIds: everyone,
    effects: hit(2100),
  },
  {
    ...toll,
    id: 'toll',
    severity: 'medium' as const,
    threats: ['burst' as const],
    name: 'Toll',
    description: 'Medium group-wide instant damage',
    firstMs: 32_000,
    targetIds: everyone,
    effects: hit(1800),
  },
  {
    ...toll,
    id: 'fallingBell',
    severity: 'medium' as const,
    threats: ['movement' as const, 'randomness' as const],
    name: 'Falling Bell',
    description: 'Red pool: move out, or take a medium hit',
    firstMs: 40_000,
    targetIds: ['healer'],
    pool: { kind: 'avoid' as const, warnMs: 4000, squares: 3 },
    effects: hit(2000),
  },
  {
    ...toll,
    id: 'hammerBlow',
    severity: 'hard' as const,
    threats: ['tank' as const],
    name: 'Hammer Blow',
    description: 'Hard hit on the tank',
    firstMs: 42_000,
    targetIds: ['tank'],
    effects: hit(7500),
  },
  {
    ...toll,
    id: 'burningMark',
    severity: 'light' as const,
    threats: ['dispelling' as const],
    name: 'Burning Mark',
    description: 'Two allies receive a light dispellable DoT',
    firstMs: 52_000,
    targetIds: ['mage', 'rogue'],
    effects: [
      {
        type: 'damageOverTime' as const,
        amount: 500,
        everyMs: 2000,
        durationMs: 12_000,
        dispellable: true,
      },
    ],
  },
];

/** The order matters: things due at the same moment happen in this order. */
export const mechanics = [...steady, ...attacks];
