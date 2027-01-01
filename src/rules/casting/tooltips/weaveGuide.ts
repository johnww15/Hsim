import type { Weave } from '@/rules/units';
import type { Ability } from '@/rules/casting/schema';
import { seconds } from '@/rules/casting/abilityEffects/effect';
import { BRANCHES, percent, STRONG_SCALE, SWIFT_PACE, THREADED } from '@/rules/casting/weave';

const NOTHING = 'Nothing';

const OUTCOMES: Record<Weave, (ability: Ability) => string> = {
  threaded: ({ channel, effects }) => {
    if (channel) {
      return `+${percent(THREADED.share - 1)} heal over time`;
    }
    const direct = effects.some((effect) => effect.type === 'heal');
    return direct ? `${percent(THREADED.share)} over ${seconds(THREADED.durationMs)}` : NOTHING;
  },
  swift: ({ castMs, channel }) => {
    if (castMs === 0) {
      return NOTHING;
    }
    const time = seconds(castMs * SWIFT_PACE);
    return channel ? `${time} channel, faster ticks` : `${time} cast`;
  },
  strong: ({ channel, target, effects }) => {
    const heal = effects.find((effect) => effect.type === 'heal');
    if (!heal) {
      const jumps = effects.some((effect) => effect.type === 'charge');
      return `+${percent(STRONG_SCALE - 1)}${jumps ? ' a jump' : ''}`;
    }
    const each = channel ? ' each tick' : target === 'group' ? ' each' : '';
    return `Heals ${Math.round(heal.amount * STRONG_SCALE)}${each}`;
  },
  guarded: () => 'Overhealing becomes a shield',
  branching: ({ target, castMs }) =>
    target === 'ally' && castMs === 0 ? `+${BRANCHES} additional targets` : NOTHING,
};

/**
 * What the weave this spell leaves does to each spell that could come next, for
 * the fuller tooltip. Nothing for a spell that leaves no weave.
 */
export function weaveGuide(ability: Ability, abilities: Ability[]) {
  const left = ability.weave?.leaves;
  if (!left) {
    return [];
  }
  return abilities.flatMap((next) => {
    if (!next.weave) {
      return [];
    }
    const gains = next.weave.ignores.includes(left) ? NOTHING : OUTCOMES[left](next);
    return [{ next: next.name, gains }];
  });
}
