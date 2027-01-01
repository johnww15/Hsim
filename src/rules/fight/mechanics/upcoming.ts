import type { Encounter, Severity } from '@/rules/fight/schema';

/** Who an attack is going to hurt, and how. */
export type Threat =
  'tank' | 'single' | 'several' | 'everyone' | 'overTime' | 'absorb' | 'soak' | 'avoid';

export interface UpcomingEvent {
  key: string;
  name: string;
  /** Simulation time at which it happens. */
  at: number;
  kind: 'attack' | 'burst' | 'enrage';
  /** When a burst stops. Absent for a single hit. */
  endsAt?: number;
  /** Absent for enrage, which is not an attack. */
  threat?: Threat;
  severity?: Severity;
}

/** The kind of harm an attack does, which picks its icon. */
export function threatOf(encounter: Encounter, entry: Encounter['mechanics'][number]): Threat {
  // A pool is answered by where the healer stands, whoever it hurts.
  if (entry.pool) {
    return entry.pool.kind;
  }
  if (entry.effects.some((effect) => effect.type === 'damageOverTime')) {
    return 'overTime';
  }
  // One that also hits is shown by who it hits.
  if (entry.effects.every((effect) => effect.type === 'healAbsorb')) {
    return 'absorb';
  }
  const hits = entry.pick === 'all' ? entry.targetIds.length : 1;
  if (hits === 1) {
    const onTank =
      entry.pick === 'all' &&
      encounter.units.find((unit) => unit.id === entry.targetIds[0])?.role === 'tank';
    return onTank ? 'tank' : 'single';
  }
  const groupSize = encounter.units.filter((unit) => unit.team === 'group').length;
  return hits >= groupSize ? 'everyone' : 'several';
}

/**
 * What the player is warned about: attacks within the window, bursts until
 * they end, and enrage however far off it is. Hidden ones are left out.
 */
export function upcomingEvents(
  encounter: Encounter,
  now: number,
  windowMs: number,
): UpcomingEvent[] {
  const events: UpcomingEvent[] = [];
  for (const entry of encounter.mechanics) {
    // A pool gives its own warning, on the grid.
    if (entry.steady || entry.hidden || entry.pool) {
      continue;
    }
    const lastsMs = entry.burst?.durationMs ?? 0;
    const passed = Math.max(0, Math.floor((now - lastsMs - entry.firstMs) / entry.everyMs) + 1);
    for (let turn = passed; ; turn++) {
      const at = entry.firstMs + turn * entry.everyMs;
      if (at > now + windowMs) {
        break;
      }
      const threat = threatOf(encounter, entry);
      const { name, severity } = entry;
      const event = { key: `${entry.id}-${turn}`, name, at, threat, severity };
      events.push(
        entry.burst
          ? { ...event, kind: 'burst', endsAt: at + lastsMs }
          : { ...event, kind: 'attack' },
      );
    }
  }
  const { enrage } = encounter;
  if (enrage && enrage.afterMs > now) {
    events.push({ key: 'enrage', name: 'Enrage', at: enrage.afterMs, kind: 'enrage' });
  }
  return events.sort((a, b) => a.at - b.at);
}
