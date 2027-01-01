import { defineClass } from '@/content/classes/classProfile';

/** The share of strain taken from health each second. The class card quotes it too. */
const STRAIN_DRAIN = 0.05;

/**
 * A healer who pays with their own health: casting builds up strain that drains
 * into it, and striking the boss eases some. Placeholder numbers, to be
 * tuned by playing.
 */
export const vitalist = defineClass({
  id: 'vitalist',
  name: 'The Vitalist',
  description:
    'Pays for heals with their own health. Staying alive is as much the job as keeping the group alive.',
  resources: { strain: { drain: STRAIN_DRAIN } },
  traits: ['Strain', 'Health as a price'],
  advanced: {
    difficulty: 3,
    points: [
      'Healing builds up strain that hurts you',
      `You lose ${Math.round(STRAIN_DRAIN * 100)}% of your strain as health every second`,
      'Reduce your strain before it gets the better of you',
      'Choose between healing others and saving yourself',
    ],
  },
  emblem: 'heart',
  tone: 'red',
  abilities: [
    {
      id: 'strike',
      name: 'Strike',
      description: 'Deals damage to the boss, reduces your strain and heals you.',
      tip: 'Use it whenever nobody needs you.',
      target: 'enemy',
      castMs: 0,
      cooldownMs: 0,
      effects: [
        { type: 'damage', amount: 600 },
        { type: 'restoreResource', resource: 'strain', amount: 600 },
        { type: 'restoreResource', resource: 'health', amount: 600 },
      ],
    },
    {
      id: 'bloodbond',
      name: 'Bloodbond',
      description: 'Heals your target over time, and additional targets with them.',
      tip: 'Your mainstay.',
      target: 'ally',
      cost: { strain: 2250 },
      extraTargets: 1,
      castMs: 0,
      cooldownMs: 0,
      effects: [{ type: 'healOverTime', amount: 400, durationMs: 9000 }],
    },
    {
      id: 'sacrifice',
      name: 'Sacrifice',
      description: 'Heals one ally for a large amount instantly.',
      tip: 'For someone who cannot wait.',
      target: 'ally',
      cost: { strain: 1200 },
      castMs: 0,
      cooldownMs: 0,
      effects: [{ type: 'heal', amount: 3000 }],
    },
    {
      id: 'bloodrush',
      name: 'Bloodrush',
      description:
        'Instantly heals all allies affected by your heal over time effects, once for each effect. Those effects carry on.',
      tip: 'Stronger the more heals over time you have active.',
      target: 'group',
      cost: { strain: 600 },
      castMs: 0,
      cooldownMs: 8000,
      effects: [{ type: 'pulse', amount: 1000 }],
    },
    {
      id: 'equalise',
      name: 'Equalise',
      description: 'Health is redistributed equally across the group. Adds no healing.',
      tip: 'Stabilises the group when health is uneven.',
      target: 'group',
      cost: { strain: 2250 },
      castMs: 0,
      cooldownMs: 45_000,
      effects: [{ type: 'equaliseHealth' }],
    },
    {
      id: 'cleanse',
      name: 'Cleanse',
      description: 'Removes a harmful effect from one ally.',
      tip: 'Look for the tint along the bottom of a frame.',
      target: 'ally',
      cost: { strain: 500 },
      castMs: 0,
      cooldownMs: 8000,
      effects: [{ type: 'dispel' }],
    },
    {
      id: 'revitalise',
      name: 'Revitalise',
      description: 'Reduces your strain by a large share.',
      tip: 'Use it to manage your strain levels.',
      target: 'self',
      castMs: 0,
      cooldownMs: 10_000,
      offGcd: true,
      effects: [{ type: 'restoreResource', resource: 'strain', share: 0.5, atLeast: 1000 }],
    },
  ],
  places: ['bloodbond'],
  looks: {
    strike: { tone: 'white', icon: 'sword' },
    bloodbond: { tone: 'rose', icon: 'link' },
    sacrifice: { tone: 'red', icon: 'heart' },
    bloodrush: { tone: 'amber', icon: 'surge' },
    equalise: { tone: 'cyan', icon: 'equals' },
    cleanse: { tone: 'violet', icon: 'drop' },
    revitalise: { tone: 'green', icon: 'renew' },
  },
});
