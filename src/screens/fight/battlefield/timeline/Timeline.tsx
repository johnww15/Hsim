import type { CSSProperties } from 'react';
import { upcomingEvents, type Encounter, type UpcomingEvent } from '../../../../rules/fight';
import { ThreatIcon } from '../../../shared/icons/ThreatIcon';

/** How far ahead the track reaches. */
const WINDOW_MS = 20_000;
/** How long before an attack lands its label glows. */
const SOON_MS = 1000;
/** The height of a label, as a share of the room it can move in. */
const LABEL = 22 / (240 - 22);

/**
 * Places each attack by how soon it is: 0 is "now", 1 is the top of the track.
 * Labels go on the right, or on the left where they would land on one another,
 * so attacks landing together share one line. If neither side has room, the
 * label moves up. One pushed off the top waits until there is room. Enrage is
 * not moved: its words are on the left, so what would cover them goes right.
 */
function placeLines(events: UpcomingEvent[], now: number, enrageDue: number) {
  const lines: { event: UpcomingEvent; away: number; side: 'left' | 'right' }[] = [];
  const free = { right: 0, left: 0 };
  for (const event of events) {
    const due = (event.at - now) / WINDOW_MS;
    const onEnrage = due > enrageDue - LABEL && due < enrageDue + LABEL;
    const side = onEnrage || due >= free.right || free.right <= free.left ? 'right' : 'left';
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
  // Enrage waits above the track until it is near enough to come down it.
  const enrage = events.find((event) => event.kind === 'enrage');
  const enrageDue = enrage ? (enrage.at - now) / WINDOW_MS : Infinity;
  const coming = enrageDue <= 1;
  const lines = placeLines(
    events.filter((event) => event !== enrage && event.at > now),
    now,
    enrageDue,
  );

  return (
    <aside
      className="timeline"
      data-tour="timeline"
      aria-label="Timeline"
    >
      <p className="timeline-waiting">
        {enrage && !coming && (
          <span className="timeline-enrage">{`Enrage in ${secondsUntil(enrage.at)}s`}</span>
        )}
      </p>
      <ol className="timeline-track">
        {enrage && coming && (
          <li
            className="timeline-enrage timeline-enrage-coming"
            style={{ '--away': enrageDue } as CSSProperties}
          >
            {`Enrage in ${secondsUntil(enrage.at)}s`}
          </li>
        )}
        {lines.map(({ event, away, side }) => (
          <li
            key={event.key}
            className={`timeline-event timeline-${event.kind} timeline-${side}${
              event.at - now <= SOON_MS ? ' timeline-soon' : ''
            }`}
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
