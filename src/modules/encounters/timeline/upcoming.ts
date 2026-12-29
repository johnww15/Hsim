import type { Encounter } from '../definitions/schema';

export interface UpcomingEvent {
  key: string;
  name: string;
  /** Simulation time at which it happens. */
  at: number;
  kind: 'attack' | 'burst' | 'enrage';
  /** When a burst stops. Absent for a single hit. */
  endsAt?: number;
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
      const event = { key: `${entry.id}-${turn}`, name: entry.name, at };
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
