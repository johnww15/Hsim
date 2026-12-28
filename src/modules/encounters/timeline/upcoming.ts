import type { Encounter } from '../definitions/schema';

export interface UpcomingEvent {
  key: string;
  name: string;
  /** Simulation time at which it happens. */
  at: number;
  kind: 'attack' | 'enrage';
}

/**
 * What the player is warned about: scripted attacks within the window, and
 * enrage however far off it is. Hidden attacks and constant damage are left out.
 */
export function upcomingEvents(encounter: Encounter, now: number, windowMs: number): UpcomingEvent[] {
  const events: UpcomingEvent[] = [];
  for (const entry of encounter.script ?? []) {
    if (entry.hidden) continue;
    const passed = Math.max(0, Math.floor((now - entry.firstMs) / entry.everyMs) + 1);
    for (let turn = passed; ; turn++) {
      const at = entry.firstMs + turn * entry.everyMs;
      if (at > now + windowMs) break;
      events.push({ key: `${entry.id}-${turn}`, name: entry.name, at, kind: 'attack' });
    }
  }
  const { enrage } = encounter;
  if (enrage && enrage.afterMs > now) {
    events.push({ key: 'enrage', name: 'Enrage', at: enrage.afterMs, kind: 'enrage' });
  }
  return events.sort((a, b) => a.at - b.at);
}
