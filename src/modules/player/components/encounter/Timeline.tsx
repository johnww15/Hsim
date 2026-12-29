import type { CSSProperties } from 'react';
import { upcomingEvents, type Encounter } from '../../../encounters';

/** How far ahead the track reaches. */
const WINDOW_MS = 20_000;

/**
 * Coming attacks moving down towards the "now" line at the bottom. A burst is
 * a block in its own lane, as tall as it is long.
 */
export function Timeline({ encounter, now }: { encounter: Encounter; now: number }) {
  const events = upcomingEvents(encounter, now, WINDOW_MS);
  const secondsUntil = (at: number) => Math.ceil((at - now) / 1000);
  // Enrage is far off for most of the fight, so it waits above the track.
  const waiting = events.find((event) => event.at - now > WINDOW_MS);
  /** Where a moment sits on the track: 0 is "now", 1 is the top. */
  const away = (at: number) => Math.min(1, Math.max(0, (at - now) / WINDOW_MS));
  // A burst under way counts down to its end, one still coming to its start.
  const countdown = ({ at, endsAt }: (typeof events)[number]) =>
    endsAt !== undefined && at <= now ? `${secondsUntil(endsAt)}s left` : `${secondsUntil(at)}s`;

  return (
    <aside
      className="timeline"
      aria-label="Timeline"
    >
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
              style={
                {
                  '--away': away(event.at),
                  '--until': away(event.endsAt ?? event.at),
                } as CSSProperties
              }
            >
              <span>{event.name}</span>
              <span>{countdown(event)}</span>
            </li>
          ))}
      </ol>
      <p className="timeline-now">Now</p>
    </aside>
  );
}
