import type { CSSProperties } from 'react';
import { upcomingEvents, type Encounter } from '../../encounters';

/** How far ahead the track reaches. */
const WINDOW_MS = 20_000;

/** Coming attacks moving down towards the "now" line at the bottom. */
export function Timeline({ encounter, now }: { encounter: Encounter; now: number }) {
  const events = upcomingEvents(encounter, now, WINDOW_MS);
  const secondsUntil = (at: number) => Math.ceil((at - now) / 1000);
  // Enrage is far off for most of the fight, so it waits above the track.
  const waiting = events.find((event) => event.at - now > WINDOW_MS);

  return (
    <aside className="timeline" aria-label="Timeline">
      <p className="timeline-waiting">
        {waiting && `${waiting.name} in ${secondsUntil(waiting.at)}s`}
      </p>
      <ol className="timeline-track">
        {events
          .filter((event) => event !== waiting)
          .map((event) => (
            <li
              key={event.key}
              className={`timeline-event timeline-${event.kind}`}
              style={{ '--away': (event.at - now) / WINDOW_MS } as CSSProperties}
            >
              <span>{event.name}</span>
              <span>{secondsUntil(event.at)}s</span>
            </li>
          ))}
      </ol>
      <p className="timeline-now">Now</p>
    </aside>
  );
}
