import { upcomingEvents, type Encounter, type UpcomingEvent } from '@/rules/fight';
import { ThreatIcon } from '@/screens/shared/icons/ThreatIcon';
import { Bar } from '@/screens/shared/bars/Bar';

/** How long before an attack lands the boss is seen casting it. */
const CAST_MS = 3000;

interface BossCastBarProps {
  encounter: Encounter;
  now: number;
}

export function BossCastBar({ encounter, now }: BossCastBarProps) {
  const events = upcomingEvents(encounter, now, CAST_MS);
  const coming = events.filter((event) => event.at > now && event.at - now <= CAST_MS);
  // Attacks landing at the same moment share the bar.
  const casting = coming.filter((event) => event.at === coming[0]!.at);
  // A burst under way is channelled. It keeps the bar, so its length stays in
  // view, and anything cast meanwhile is named beside it.
  const burst = events.find((event) => event.endsAt !== undefined && event.at <= now);

  return (
    <div className="boss-cast">
      {burst ? (
        <Cast
          events={[burst, ...casting]}
          value={burst.endsAt! - now}
          max={burst.endsAt! - burst.at}
          now={now}
        />
      ) : (
        casting.length > 0 && (
          <Cast
            events={casting}
            value={CAST_MS - (casting[0]!.at - now)}
            max={CAST_MS}
            now={now}
          />
        )
      )}
    </div>
  );
}

interface CastProps {
  events: UpcomingEvent[];
  value: number;
  max: number;
  now: number;
}

function Cast({ events, value, max, now }: CastProps) {
  // Attacks ending at the same moment share one countdown.
  const endOf = (event: UpcomingEvent) => (event.at > now ? event.at : event.endsAt!);

  return (
    <Bar
      label="Boss cast"
      kind="cast"
      value={value}
      max={max}
      text={events.map((event, index) => {
        const next = events[index + 1];
        return (
          <span key={event.key}>
            {event.threat && (
              <ThreatIcon
                threat={event.threat}
                severity={event.severity}
              />
            )}
            {event.name}
            {(!next || endOf(next) !== endOf(event)) &&
              ` ${((endOf(event) - now) / 1000).toFixed(1)}s`}
          </span>
        );
      })}
    />
  );
}
