import { defineClass } from './classProfile';

/** The share of strain taken from health each second. The class card quotes it too. */
const STRAIN_DRAIN = 0.05;

/**
 * A healer who pays with their own health: casting builds up strain that drains
 * into it, and striking the boss eases some. Placeholder numbers, to be
 * tuned by playing.
 */
export const vitalist = defineClass({
  id: 'vitalist',
  name: 'Vitalist',
  description:
    'Pays for heals with their own health. Staying alive is as much the job as keeping the group alive.',
  resources: { strain: { drain: STRAIN_DRAIN } },
  traits: ['Strain', 'Health as a price'],
  advanced: {
    difficulty: 3,
    points: [
      'Healing builds up strain that hurts you',
      `You lose ${Math.round(STRAIN_DRAIN * 100)}% of your strain as health every second`,
      'Ease your strain before it gets the better of you',
      'Choose between healing others and saving yourself',
    ],
  },
  emblem: 'heart',
  tone: 'red',
  abilities: [
    {
      id: 'strike',
      name: 'Strike',
      description: 'Hits the boss, which eases your strain and heals you.',
      tip: 'Use it whenever nobody needs you.',
      target: 'enemy',
      castMs: 0,
      cooldownMs: 0,
      effects: [
        { type: 'damage', amount: 60 },
        { type: 'restoreResource', resource: 'strain', amount: 60 },
        { type: 'restoreResource', resource: 'health', amount: 60 },
      ],
    },
    {
      id: 'bloodbond',
      name: 'Bloodbond',
      description: 'Heals your target over time, and one other ally with them.',
      tip: 'Your mainstay.',
      target: 'ally',
      cost: { strain: 225 },
      extraTargets: 1,
      castMs: 0,
      cooldownMs: 0,
      effects: [{ type: 'healOverTime', amount: 40, durationMs: 9000 }],
    },
    {
      id: 'sacrifice',
      name: 'Sacrifice',
      description: 'Heals one ally for a large amount immediately.',
      tip: 'For someone who cannot wait.',
      target: 'ally',
      cost: { strain: 120 },
      castMs: 0,
      cooldownMs: 0,
      effects: [{ type: 'heal', amount: 300 }],
    },
    {
      id: 'bloodrush',
      name: 'Bloodrush',
      description:
        'Every heal over time you have out heals its ally again, at once. The heals carry on.',
      tip: 'Spread your heals before you use it.',
      target: 'party',
      cost: { strain: 60 },
      castMs: 0,
      cooldownMs: 8000,
      effects: [{ type: 'pulse', amount: 100 }],
    },
    {
      id: 'equalise',
      name: 'Equalise',
      description:
        'Moves health between party members until all have the same share of their own. Adds no healing.',
      tip: 'For when one is near death and others are well.',
      target: 'party',
      cost: { strain: 225 },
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
      cost: { strain: 50 },
      castMs: 0,
      cooldownMs: 8000,
      effects: [{ type: 'dispel' }],
    },
    {
      id: 'revitalise',
      name: 'Revitalise',
      description: 'Removes a large share of your strain.',
      tip: 'Use it when strain is high.',
      target: 'self',
      castMs: 0,
      cooldownMs: 10_000,
      offGcd: true,
      effects: [{ type: 'restoreResource', resource: 'strain', share: 0.5, atLeast: 100 }],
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
  tips: [
    'You have no mana. Casting builds up strain, which drains into your health, and it can kill you.',
    'Strike eases strain and heals you. Use it whenever nobody needs you.',
    'Bloodrush heals most when your heals over time are on many allies.',
    'A tint along the bottom of a frame means Cleanse can remove the harmful effect.',
  ],
});
