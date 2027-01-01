import { costsOf, type CombatEvent, type Cost } from '@/rules/combat';

interface Healed {
  effective: number;
  overheal: number;
  /** Damage a shield took instead of health. */
  absorbed: number;
}

export interface AbilityTotals extends Healed {
  id: string;
  uses: number;
  /** By resource. */
  spent: Cost;
  /** Health passed between allies, which is not healing. */
  moved: number;
  /** Done to enemies by the healer's own attacks. */
  damage: number;
}

export interface UnitTotals extends Healed {
  id: string;
  /** Health lost, so what a shield took is not counted. */
  damageTaken: number;
  diedAt: number | null;
}

export interface Summary extends Healed {
  spent: Cost;
  abilities: AbilityTotals[];
  units: UnitTotals[];
}

const nothing = () => ({ effective: 0, overheal: 0, absorbed: 0 });

/**
 * How well the healer did, worked out from what happened. Only the healer's
 * healing counts, and only the group's members are listed.
 */
export function summarise(
  events: readonly CombatEvent[],
  healerId: string,
  groupIds: string[],
): Summary {
  const total: Healed & { spent: Cost } = { ...nothing(), spent: {} };
  const units = new Map<string, UnitTotals>(
    groupIds.map((id) => [id, { id, ...nothing(), damageTaken: 0, diedAt: null }]),
  );
  const abilities = new Map<string, AbilityTotals>();
  const ability = (id: string) => {
    const found: AbilityTotals = abilities.get(id) ?? {
      id,
      uses: 0,
      spent: {},
      moved: 0,
      damage: 0,
      ...nothing(),
    };
    abilities.set(id, found);
    return found;
  };

  for (const event of events) {
    if (event.type === 'abilityPaid' && event.sourceId === healerId) {
      ability(event.abilityId).uses += 1;
      for (const [resource, amount] of costsOf(event.cost)) {
        for (const { spent } of [total, ability(event.abilityId)]) {
          spent[resource] = (spent[resource] ?? 0) + amount;
        }
      }
    } else if (event.type === 'healing' && event.sourceId === healerId) {
      for (const sum of [total, ability(event.effectId), units.get(event.targetId)]) {
        if (!sum) {
          continue;
        }
        sum.effective += event.effective;
        sum.overheal += event.overheal;
      }
    } else if (event.type === 'healAbsorbed' && event.sourceId === healerId) {
      // Spent on an absorb, and so as much use as health restored.
      for (const sum of [total, ability(event.effectId), units.get(event.targetId)]) {
        if (sum) {
          sum.effective += event.amount;
        }
      }
    } else if (event.type === 'absorbed' && event.sourceId === healerId) {
      for (const sum of [total, ability(event.effectId), units.get(event.targetId)]) {
        if (sum) {
          sum.absorbed += event.amount;
        }
      }
    } else if (event.type === 'healthMoved' && event.sourceId === healerId) {
      ability(event.effectId).moved += event.amount;
    } else if (event.type === 'damage' && event.sourceId === healerId) {
      ability(event.effectId).damage += event.amount;
    } else if (event.type === 'damage' || event.type === 'healthLost') {
      const unit = units.get(event.targetId);
      if (unit) {
        unit.damageTaken += event.amount;
      }
    } else if (event.type === 'death') {
      const unit = units.get(event.targetId);
      if (unit) {
        unit.diedAt = event.time;
      }
    }
  }
  return { ...total, abilities: [...abilities.values()], units: [...units.values()] };
}
