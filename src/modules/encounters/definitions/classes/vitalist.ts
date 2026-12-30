import { defineClass } from './classProfile';

/**
 * A healer who pays with their own health: casting builds up strain that drains
 * into it, and striking the boss eases some. Placeholder numbers, to be
 * tuned by playing.
 */
export const vitalist = defineClass({
  id: 'vitalist',
  name: 'Vitalist',
  description:
    'Has no mana. Builds up strain that drains into their own health, and strikes the boss to ease it.',
  resources: { strain: { drain: 0.05 } },
  abilities: [
    {
      id: 'strike',
      name: 'Strike',
      description: 'Hits the boss, eases strain and heals you. Weave it in between your heals.',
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
      description: 'Heals over time on the target and one other ally. Your mainstay.',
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
      description: 'A large heal at once, for more strain.',
      target: 'ally',
      cost: { strain: 120 },
      castMs: 0,
      cooldownMs: 0,
      effects: [{ type: 'heal', amount: 300 }],
    },
    {
      id: 'bloodrush',
      name: 'Bloodrush',
      description: 'Makes your heals over time surge at once. Spread them before you use it.',
      target: 'party',
      cost: { strain: 60 },
      castMs: 0,
      cooldownMs: 8000,
      effects: [{ type: 'pulse', amount: 100 }],
    },
    {
      id: 'equalise',
      name: 'Equalise',
      description: 'Levels the party out. For when one is near death and others are well.',
      target: 'party',
      cost: { strain: 225 },
      castMs: 0,
      cooldownMs: 45_000,
      effects: [{ type: 'equaliseHealth' }],
    },
    {
      id: 'cleanse',
      name: 'Cleanse',
      description: 'Takes a harmful effect off an ally. It cannot be used again for a while.',
      target: 'ally',
      cost: { strain: 50 },
      castMs: 0,
      cooldownMs: 8000,
      effects: [{ type: 'dispel' }],
    },
    {
      id: 'revitalise',
      name: 'Revitalise',
      description: 'Cuts your strain in half, or by more when you have little.',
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
