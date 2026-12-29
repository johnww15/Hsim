import type { CombatEvent } from '../../combat';

interface Healed {
  effective: number;
  overheal: number;
  /** Damage a shield took instead of health. */
  absorbed: number;
}

export interface AbilityTotals extends Healed {
  id: string;
  uses: number;
  mana: number;
}

export interface UnitTotals extends Healed {
  id: string;
  /** Health lost, so what a shield took is not counted. */
  damageTaken: number;
  diedAt: number | null;
}

export interface Summary extends Healed {
  mana: number;
  abilities: AbilityTotals[];
  units: UnitTotals[];
}

const nothing = () => ({ effective: 0, overheal: 0, absorbed: 0 });

/**
 * How well the healer did, worked out from what happened. Only the healer's
 * healing counts, and only the party's members are listed.
 */
export function summarise(
  events: readonly CombatEvent[],
  healerId: string,
  partyIds: string[],
): Summary {
  const total = { ...nothing(), mana: 0 };
  const units = new Map<string, UnitTotals>(
    partyIds.map((id) => [id, { id, ...nothing(), damageTaken: 0, diedAt: null }]),
  );
  const abilities = new Map<string, AbilityTotals>();
  const ability = (id: string) => {
    const found = abilities.get(id) ?? { id, uses: 0, mana: 0, ...nothing() };
    abilities.set(id, found);
    return found;
  };

  for (const event of events) {
    if (event.type === 'manaSpent' && event.sourceId === healerId) {
      total.mana += event.amount;
      ability(event.abilityId).mana += event.amount;
      ability(event.abilityId).uses += 1;
    } else if (event.type === 'healing' && event.sourceId === healerId) {
      for (const sum of [total, ability(event.effectId), units.get(event.targetId)]) {
        if (!sum) {
          continue;
        }
        sum.effective += event.effective;
        sum.overheal += event.overheal;
      }
    } else if (event.type === 'absorbed' && event.sourceId === healerId) {
      for (const sum of [total, ability(event.effectId), units.get(event.targetId)]) {
        if (sum) {
          sum.absorbed += event.amount;
        }
      }
    } else if (event.type === 'damage') {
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
