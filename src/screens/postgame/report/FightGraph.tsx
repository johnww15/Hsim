import { useState, type KeyboardEvent, type PointerEvent } from 'react';
import { BIN_MS, fightSeries, type Bin, type Mark, type Row } from '../../../rules/reports';
import type { FightReport } from '../../controller/fightController';
import { namesIn, steadyIds } from './reportNames';

const WIDTH = 640;
const LEFT = 92;
const RIGHT = 8;
const PLOT_HEIGHT = 140;
const TOP = 8;
const ROW = 18;
const SERIES = [
  { key: 'damage', name: 'Incoming damage' },
  { key: 'healing', name: 'Healing and shields' },
] as const;

/** Damage against healing over the fight, with what happened underneath on the same time scale. */
export function FightGraph({ report }: { report: FightReport }) {
  const { events, encounter } = report;
  const { unitName, actionName } = namesIn(report);
  const groupIds = encounter.units.filter((unit) => unit.team === 'group').map((unit) => unit.id);
  const series = fightSeries(events, encounter.healerId, groupIds, steadyIds(report));
  /** The step being looked at. */
  const [at, setAt] = useState<number | null>(null);
  const { bins, rows, durationMs } = series;

  const x = (time: number) => LEFT + (time / Math.max(durationMs, 1)) * (WIDTH - LEFT - RIGHT);
  const peak = Math.max(100, ...bins.flatMap((bin) => [bin.damage, bin.healing]));
  const top = Math.ceil(peak / 100) * 100;
  const y = (value: number) => TOP + PLOT_HEIGHT * (1 - value / top);
  const rowsTop = TOP + PLOT_HEIGHT + 22;
  const height = rowsTop + rows.length * ROW;
  const path = (key: 'damage' | 'healing') =>
    bins.map((bin) => `${x((bin.from + bin.to) / 2)},${y(bin[key])}`).join(' ');
  const nameOf = (row: Row) => (row.kind === 'death' ? 'Deaths' : actionName(row.id));

  function describe(bin: Bin): string {
    const happened = rows.flatMap((row) =>
      row.marks
        .filter((mark) => mark.from >= bin.from && mark.from < bin.from + BIN_MS)
        .map((mark) =>
          mark.unitId
            ? `${unitName(mark.unitId)} dies`
            : `${nameOf(row)}${mark.interrupted ? ' (interrupted)' : ''}`,
        ),
    );
    const span = `${Math.round(bin.from / 1000)} to ${Math.round(bin.to / 1000)}s`;
    const rates = `damage ${Math.round(bin.damage)}/s, healing ${Math.round(bin.healing)}/s`;
    return `${span}: ${rates}${happened.length ? `. ${[...new Set(happened)].join(', ')}` : ''}`;
  }

  function onPointerMove(event: PointerEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const inChart = ((event.clientX - box.left) / box.width) * WIDTH;
    const time = ((inChart - LEFT) / (WIDTH - LEFT - RIGHT)) * durationMs;
    setAt(Math.min(Math.max(Math.floor(time / BIN_MS), 0), bins.length - 1));
  }

  function onKeyDown(event: KeyboardEvent) {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) {
      return;
    }
    event.preventDefault();
    setAt((current) => Math.min(Math.max((current ?? -step) + step, 0), bins.length - 1));
  }

  const shown = at === null ? undefined : bins[at];
  const markWidth = (mark: Mark) => Math.max(x(mark.to) - x(mark.from), 4);

  return (
    <figure className="graph">
      <ul className="graph-legend">
        {SERIES.map(({ key, name }) => (
          <li key={key}>
            <span className={`graph-key graph-${key}`} />
            {name}
          </li>
        ))}
      </ul>
      <p
        className="graph-readout"
        aria-live="polite"
      >
        {shown ? describe(shown) : 'Point at the graph, or use the arrow keys, to see a moment.'}
      </p>
      <svg
        viewBox={`0 0 ${WIDTH} ${height}`}
        role="img"
        aria-label="Damage and healing over time"
        tabIndex={0}
        onPointerMove={onPointerMove}
        onPointerLeave={() => setAt(null)}
        onKeyDown={onKeyDown}
      >
        {[0, top / 2, top].map((value) => (
          <g key={value}>
            <line
              className="graph-grid"
              x1={LEFT}
              x2={WIDTH - RIGHT}
              y1={y(value)}
              y2={y(value)}
            />
            <text
              x={LEFT - 6}
              y={y(value) + 4}
              textAnchor="end"
            >
              {value}/s
            </text>
          </g>
        ))}
        {Array.from({ length: Math.floor(durationMs / 10_000) + 1 }, (_, i) => i * 10_000).map(
          (time) => (
            <text
              key={time}
              x={x(time)}
              y={TOP + PLOT_HEIGHT + 14}
              textAnchor="middle"
            >
              {time / 1000}s
            </text>
          ),
        )}
        {SERIES.map(({ key }) => (
          <polyline
            key={key}
            className={`graph-line graph-${key}`}
            points={path(key)}
          />
        ))}
        {rows.map((row, i) => (
          <g
            key={`${row.kind}:${row.id}`}
            transform={`translate(0 ${rowsTop + i * ROW})`}
          >
            <line
              className="graph-grid"
              x1={LEFT}
              x2={WIDTH - RIGHT}
              y1={ROW / 2}
              y2={ROW / 2}
            />
            <text
              x={0}
              y={ROW / 2 + 4}
            >
              {nameOf(row)}
            </text>
            {row.marks.map((mark, j) =>
              row.kind === 'death' ? (
                <text
                  key={j}
                  x={x(mark.from)}
                  y={ROW / 2 + 4}
                  textAnchor="middle"
                >
                  ✕<title>{`${unitName(mark.unitId!)} dies`}</title>
                </text>
              ) : (
                <rect
                  key={j}
                  className={`graph-mark graph-${row.kind === 'attack' ? 'damage' : 'healing'}${mark.interrupted ? ' graph-interrupted' : ''}`}
                  x={Math.min(x(mark.from), WIDTH - RIGHT - markWidth(mark))}
                  y={4}
                  width={markWidth(mark)}
                  height={ROW - 8}
                  rx={2}
                />
              ),
            )}
          </g>
        ))}
        {shown && (
          <rect
            className="graph-cursor"
            x={x(shown.from)}
            y={TOP}
            width={Math.max(x(shown.to) - x(shown.from), 2)}
            height={height - TOP}
          />
        )}
      </svg>
    </figure>
  );
}
