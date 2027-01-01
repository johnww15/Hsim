import type { CSSProperties } from 'react';
import { upcomingEvents, type Encounter, type UpcomingEvent } from '../../rules/fight';
import { ThreatIcon } from './ThreatIcon';

/** How far ahead the track reaches. */
const WINDOW_MS = 20_000;
/** The height of a label, as a share of the room it can move in. */
const LABEL = 22 / (240 - 22);

/**
 * Places each attack by how soon it is: 0 is "now", 1 is the top of the track.
 * Labels go on the right, or on the left where they would land on one another,
 * so attacks landing together share one line. If neither side has room, the
 * label moves up. One pushed off the top waits until there is room.
 */
function placeLines(events: UpcomingEvent[], now: number) {
  const lines: { event: UpcomingEvent; away: number; side: 'left' | 'right' }[] = [];
  const free = { right: 0, left: 0 };
  for (const event of events) {
    const due = (event.at - now) / WINDOW_MS;
    const side = due >= free.right || free.right <= free.left ? 'right' : 'left';
    const away = Math.max(due, free[side]);
    if (away <= 1) {
      lines.push({ event, away, side });
      free[side] = away + LABEL;
    }
  }
  return lines;
}

/** Coming attacks moving down towards the "now" line at the bottom. */
export function Timeline({ encounter, now }: { encounter: Encounter; now: number }) {
  const events = upcomingEvents(encounter, now, WINDOW_MS);
  const secondsUntil = (at: number) => Math.ceil((at - now) / 1000);
  // Enrage is far off for most of the fight, so it waits above the track.
  const waiting = events.find((event) => event.at - now > WINDOW_MS);
  const lines = placeLines(
    events.filter((event) => event !== waiting && event.at > now),
    now,
  );

  return (
    <aside
      className="timeline"
      data-tour="timeline"
      aria-label="Timeline"
    >
      <p className="timeline-waiting">
        {waiting && `${waiting.name} in ${secondsUntil(waiting.at)}s`}
      </p>
      <ol className="timeline-track">
        {lines.map(({ event, away, side }) => (
          <li
            key={event.key}
            className={`timeline-event timeline-${event.kind} timeline-${side}`}
            style={{ '--away': away } as CSSProperties}
          >
            <span>
              {event.threat && (
                <ThreatIcon
                  threat={event.threat}
                  severity={event.severity}
                />
              )}
              {event.name}
            </span>
            <span>{secondsUntil(event.at)}s</span>
          </li>
        ))}
      </ol>
      <p className="timeline-now">Now</p>
    </aside>
  );
}
