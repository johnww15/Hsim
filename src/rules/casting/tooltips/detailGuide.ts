import { seconds } from '@/rules/casting/abilityEffects';
import type { Ability } from '@/rules/casting/schema';

/**
 * The fuller tooltip of a class that does not weave. Each class answers one
 * question about every spell, the one its way of playing turns on: what mana
 * buys, when the healing comes, or what it costs in health. All of it follows
 * from the effects, so it stays true when numbers change.
 */
export type Detail =
  | { title: string; rows: [label: string, value: string][] }
  /** An idea that needs a sentence more than it needs numbers. */
  | { explanation: string };

type Rows = [label: string, value: string][];

/** What the tooltip has to be told about the fight. */
export interface DetailSetting {
  /** How many a spell on the whole group reaches. */
  groupSize: number;
  /** The share of strain taken from health each second, for a class that has it. */
  strainDrain?: number;
}

type AbilityEffect = Ability['effects'][number];
type HealOverTime = Extract<AbilityEffect, { type: 'healOverTime' }>;
type Consumer = Extract<AbilityEffect, { type: 'compress' | 'redistribute' }>;

/** What each tick heals, in turn. */
function ticksOf({ amount, durationMs, everyMs, onCast }: HealOverTime): number[] {
  if (Array.isArray(amount)) {
    return amount;
  }
  return Array<number>(durationMs / everyMs + (onCast ? 1 : 0)).fill(amount);
}

/** Each tick in turn, or one number and a count where they are all the same. */
function listed(ticks: number[]): string {
  const steady = ticks.every((tick) => tick === ticks[0]);
  return steady ? `${ticks[0]}, ${ticks.length} times` : ticks.join(', ');
}

const sum = (numbers: number[]) => numbers.reduce((total, each) => total + each, 0);
const short = (value: number) => `${Math.round(value * 10) / 10}`;

/** For a healer on mana: what each point of it, and each second, buys. */
function efficiency(ability: Ability, { groupSize }: DetailSetting): Detail | null {
  const { castMs, channel, target, cost } = ability;
  const landings = channel ? castMs / channel.tickMs : 1;
  const total = sum(
    ability.effects.map((effect) => {
      switch (effect.type) {
        case 'heal':
          return effect.amount * landings;
        case 'shield':
          return effect.amount;
        case 'healOverTime':
          return sum(ticksOf(effect));
        default:
          return 0;
      }
    }),
  );
  if (total === 0 || !cost.mana) {
    return null;
  }
  const reached = total * (target === 'group' ? groupSize : 1);
  const absorbs = ability.effects.some((effect) => effect.type === 'shield');
  const rows: Rows = [
    [absorbs ? 'Absorbed per mana' : 'Healing per mana', short(reached / cost.mana)],
  ];
  if (castMs > 0) {
    rows.push(['Healing per second cast', short(reached / (castMs / 1000))]);
  }
  return { title: 'Efficiency', rows };
}

/** Consuming is new to most players, so it is put in plain words. */
function consuming({ type, durationMs }: Consumer): string {
  const given =
    type === 'compress'
      ? `arrives within ${seconds(durationMs)} instead`
      : `is shared between allies who are hurt, over ${seconds(durationMs)}`;
  return `Consuming a heal over time ends it early. The healing it still had to give is accumulated and ${given}.`;
}

/** For a healer who prepares: each tick of a heal over time, or what consuming them means. */
function timing(ability: Ability): Detail | null {
  for (const effect of ability.effects) {
    if (effect.type === 'healOverTime') {
      const rows: Rows = [[`Every ${seconds(effect.everyMs)}`, listed(ticksOf(effect))]];
      return { title: 'Healing ticks', rows };
    }
    if (effect.type === 'compress' || effect.type === 'redistribute') {
      return { explanation: consuming(effect) };
    }
  }
  return null;
}

/**
 * For a healer who pays with health: how much damage a second a spell's strain
 * adds or takes away. Strain does a share of itself each second, so this is the
 * rate as the spell lands, and it falls as the strain drains.
 */
function health(ability: Ability, { strainDrain }: DetailSetting): Detail | null {
  if (!strainDrain) {
    return null;
  }
  const perSecond = (strain: number) => short(strain * strainDrain);
  const rows: Rows = [];
  if (ability.cost.strain) {
    rows.push(['Costs you', `${perSecond(ability.cost.strain)} damage per second`]);
  }
  for (const effect of ability.effects) {
    // A share of whatever strain is held comes to no one number, so it says nothing.
    if (effect.type === 'restoreResource' && effect.resource === 'strain' && effect.amount) {
      rows.push(['Saves you', `Up to ${perSecond(effect.amount)} damage per second`]);
    }
  }
  return rows.length > 0 ? { title: 'Strain damage', rows } : null;
}

const RESHAPES: AbilityEffect['type'][] = ['compress', 'redistribute', 'spreadNext'];

/** Which question the class answers follows from what its spells do. */
export function detailGuide(
  ability: Ability,
  abilities: Ability[],
  setting: DetailSetting,
): Detail | null {
  if (abilities.some((each) => each.cost.strain)) {
    return health(ability, setting);
  }
  if (abilities.some((each) => each.effects.some(({ type }) => RESHAPES.includes(type)))) {
    return timing(ability);
  }
  return efficiency(ability, setting);
}
