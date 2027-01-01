import type { CombatEvent } from '@/rules/combat';

/** Width of each step of the graph. Wide enough to even out attacks a second or two apart. */
export const BIN_MS = 3000;

export interface Bin {
  from: number;
  to: number;
  /** Per second, aimed at the group, whether a shield took it or not. */
  damage: number;
  /** Per second, from the healer: health restored plus damage shielded. */
  healing: number;
}

export interface Mark {
  from: number;
  /** The same as `from` for something that takes no time. */
  to: number;
  interrupted?: boolean;
  /** Who died, on the deaths row. */
  unitId?: string;
}

export interface Row {
  kind: 'attack' | 'cast' | 'death';
  /** The attack or ability; empty for deaths. */
  id: string;
  marks: Mark[];
}

export interface FightSeries {
  durationMs: number;
  bins: Bin[];
  /** Attacks, then the healer's abilities, then deaths. */
  rows: Row[];
}

/** How the fight went over time. */
export function fightSeries(
  events: readonly CombatEvent[],
  healerId: string,
  groupIds: string[],
  steadyIds: ReadonlySet<string>,
): FightSeries {
  const durationMs = events.at(-1)?.time ?? 0;
  const totals = Array.from({ length: Math.ceil(durationMs / BIN_MS) }, () => ({
    damage: 0,
    healing: 0,
  }));
  // What happens at the very end belongs to the last step.
  const binAt = (time: number) => totals[Math.min(Math.floor(time / BIN_MS), totals.length - 1)];
  const rows = new Map<string, Row>();
  const row = (kind: Row['kind'], id: string) => {
    const found = rows.get(`${kind}:${id}`) ?? { kind, id, marks: [] };
    rows.set(`${kind}:${id}`, found);
    return found;
  };
  const attacked = (id: string, time: number) => {
    if (steadyIds.has(id)) {
      return;
    }
    const { marks } = row('attack', id);
    // One mark however many it hit.
    if (marks.at(-1)?.from !== time) {
      marks.push({ from: time, to: time });
    }
  };
  /** The healer's cast still under way. */
  let casting: Mark | null = null;

  for (const event of events) {
    const bin = binAt(event.time);
    if (event.type === 'damage' && groupIds.includes(event.targetId)) {
      if (bin) {
        bin.damage += event.amount;
      }
      attacked(event.effectId, event.time);
    } else if (event.type === 'absorbed' && groupIds.includes(event.targetId)) {
      if (bin) {
        bin.damage += event.amount;
      }
      if (bin && event.sourceId === healerId) {
        bin.healing += event.amount;
      }
      attacked(event.attackId, event.time);
    } else if (event.type === 'healthLost' && groupIds.includes(event.targetId)) {
      // A cost or strain: harm to make up, though no attack.
      if (bin) {
        bin.damage += event.amount;
      }
    } else if (event.type === 'healAbsorbed' && event.sourceId === healerId) {
      if (bin) {
        bin.healing += event.amount;
      }
    } else if (event.type === 'healing' && event.sourceId === healerId) {
      if (bin) {
        bin.healing += event.effective;
      }
    } else if (event.type === 'castStarted' && event.sourceId === healerId) {
      casting = { from: event.time, to: durationMs };
      row('cast', event.abilityId).marks.push(casting);
    } else if (
      (event.type === 'castFinished' || event.type === 'castCancelled') &&
      event.sourceId === healerId &&
      casting
    ) {
      casting.to = event.time;
      casting.interrupted = event.type === 'castCancelled';
      casting = null;
    } else if (event.type === 'death' && groupIds.includes(event.targetId)) {
      row('death', '').marks.push({ from: event.time, to: event.time, unitId: event.targetId });
    }
  }

  const bins = totals.map((total, i) => {
    const from = i * BIN_MS;
    const to = Math.min(from + BIN_MS, durationMs);
    // A sliver of a last step would otherwise show as a huge rate.
    const seconds = Math.max(to - from, 1000) / 1000;
    return { from, to, damage: total.damage / seconds, healing: total.healing / seconds };
  });
  const order = { attack: 0, cast: 1, death: 2 };
  return {
    durationMs,
    bins,
    rows: [...rows.values()].sort((x, y) => order[x.kind] - order[y.kind]),
  };
}
