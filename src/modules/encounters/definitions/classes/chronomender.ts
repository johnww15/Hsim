import { defineClass } from './classProfile';

/**
 * A healer who prepares: four heals over time worth the same in all, each
 * arriving on its own schedule. Placeholder numbers, to be tuned by playing.
 */
export const chronomender = defineClass({
  id: 'chronomender',
  name: 'Chronomender',
  description:
    'Prepares ahead with heals that arrive on their own schedules, then squeezes or moves them when things go wrong.',
  abilities: [
    {
      id: 'quicken',
      name: 'Quicken',
      description: 'Most of its healing comes at once. For a hit about to land.',
      target: 'ally',
      cost: { mana: 50 },
      castMs: 0,
      cooldownMs: 0,
      effects: [
        {
          type: 'healOverTime',
          amount: [40, 36, 32, 28, 24, 22, 18, 14, 10, 8, 4, 4],
          durationMs: 11_000,
        },
      ],
    },
    {
      id: 'foresight',
      name: 'Foresight',
      description: 'Starts small and grows. Place it well before the harm you expect.',
      target: 'ally',
      cost: { mana: 50 },
      castMs: 0,
      cooldownMs: 0,
      effects: [
        {
          type: 'healOverTime',
          amount: [4, 4, 8, 10, 14, 18, 22, 24, 28, 32, 36, 40],
          durationMs: 11_000,
        },
      ],
    },
    {
      id: 'tempo',
      name: 'Tempo',
      description: 'Heals at an even pace. For steady damage.',
      target: 'ally',
      cost: { mana: 50 },
      castMs: 0,
      cooldownMs: 0,
      effects: [{ type: 'healOverTime', amount: 20, durationMs: 11_000 }],
    },
    {
      id: 'aeon',
      name: 'Aeon',
      description: 'Slow and long. Lay it early and forget it for a while.',
      target: 'ally',
      cost: { mana: 50 },
      castMs: 0,
      cooldownMs: 0,
      effects: [{ type: 'healOverTime', amount: 10, durationMs: 23_000 }],
    },
    {
      id: 'collapse',
      name: 'Collapse',
      description:
        'Brings an ally your healing still to come, all within moments. For emergencies.',
      target: 'ally',
      cost: { mana: 30 },
      castMs: 0,
      cooldownMs: 8000,
      effects: [{ type: 'compress', everyMs: 1000, durationMs: 2000 }],
    },
    {
      id: 'rewind',
      name: 'Cleanse',
      description: 'Takes a harmful effect off an ally. It cannot be used again for a while.',
      target: 'ally',
      cost: { mana: 30 },
      castMs: 0,
      cooldownMs: 8000,
      effects: [{ type: 'dispel' }],
    },
    {
      id: 'ripple',
      name: 'Ripple',
      description: 'Moves your healing to where it is needed, sharing it between everyone hurt.',
      target: 'party',
      cost: { mana: 40 },
      castMs: 0,
      cooldownMs: 12_000,
      effects: [{ type: 'redistribute', durationMs: 4000 }],
    },
    {
      id: 'echo',
      name: 'Echo',
      description: 'Cast before a heal over time to spread it across the party.',
      target: 'self',
      cost: { mana: 0 },
      castMs: 0,
      cooldownMs: 5000,
      offGcd: true,
      effects: [{ type: 'spreadNext', extraTargets: 2 }],
    },
  ],
  places: ['quicken', 'foresight', 'tempo', 'aeon'],
  looks: {
    quicken: { tone: 'amber', icon: 'falling' },
    foresight: { tone: 'rose', icon: 'rising' },
    tempo: { tone: 'cyan', icon: 'level' },
    aeon: { tone: 'white', icon: 'long' },
    collapse: { tone: 'red', icon: 'hourglass' },
    rewind: { tone: 'violet', icon: 'drop' },
    ripple: { tone: 'violet', icon: 'ripple' },
    echo: { tone: 'gold', icon: 'chevrons' },
  },
  tips: [
    'Each heal gives a little at once and the rest over time, so place it before the damage.',
    'Each ally can hold one of each heal. Casting the same one again replaces it, losing what was left.',
    'Collapse needs your healing already on the ally, so keep something on whoever may be hit.',
    'Echo then a heal covers three allies for the price of one.',
    'Ripple takes healing from those who do not need it and gives it to those who do.',
    'A tint along the bottom of a frame means Cleanse can remove the harmful effect.',
  ],
});
