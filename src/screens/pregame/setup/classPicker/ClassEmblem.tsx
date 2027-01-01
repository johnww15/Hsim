import type { BossEmblemName, EmblemName } from '@/content';

/** Points round the middle of the emblem, for rays and clock marks. */
const around = (count: number) => Array.from({ length: count }, (_, i) => (360 / count) * i);

const rays = (count: number, from: number, to: number) =>
  around(count).map((angle) => (
    <path
      key={angle}
      d={`M100 ${100 - from}V${100 - to}`}
      transform={`rotate(${angle} 100 100)`}
    />
  ));

/** Each drawn in a box 200 across: faint surrounds first, then the thing itself. */
const ART: Record<
  EmblemName | BossEmblemName,
  { behind: React.ReactNode; front: React.ReactNode }
> = {
  horns: {
    behind: rays(20, 78, 92),
    front: (
      <>
        <path d="M70 74C42 72 30 52 34 26c10 20 24 28 46 30zM130 74c28-2 40-22 36-48-10 20-24 28-46 30z" />
        <path d="M100 50c30 0 46 22 46 52 0 24-12 36-22 42v26H76v-26c-10-6-22-18-22-42 0-30 16-52 46-52z" />
        <path
          className="emblem-cut"
          d="M68 98l26 10-6 14-20-6zM132 98l-26 10 6 14 20-6zM96 128h8l6 14H90zM86 154h6v16h-6zM108 154h6v16h-6z"
        />
      </>
    ),
  },
  maw: {
    behind: rays(16, 82, 94),
    front: (
      <>
        <circle
          cx="100"
          cy="100"
          r="66"
        />
        {/* The hollow, ringed with teeth. */}
        <path
          className="emblem-cut"
          d="M100 52l10 20 22-12-6 24 24 6-20 14 16 18-25 1 3 25-18-17-14 21-6-24-22 11 9-23-24-7 21-13-16-19 25 1-2-25 18 16z"
        />
      </>
    ),
  },
  bell: {
    behind: (
      <>
        <circle
          cx="100"
          cy="100"
          r="90"
        />
        <circle
          cx="100"
          cy="100"
          r="74"
        />
      </>
    ),
    front: (
      <>
        <path d="M92 28h16v18H92zM100 42c30 0 40 26 42 56 1 22 8 34 18 42v10H40v-10c10-8 17-20 18-42 2-30 12-56 42-56z" />
        <path d="M84 156h32a16 16 0 0 1-32 0z" />
        <path
          className="emblem-cut"
          d="M58 118h84v10H58zM80 64c-8 8-10 18-11 34h9c1-14 3-24 9-30z"
        />
      </>
    ),
  },
  chalice: {
    behind: rays(16, 70, 92),
    front: (
      <>
        <path d="M58 62h84c0 34-18 52-42 52S58 96 58 62z" />
        <path d="M93 112h14v30l22 12v10H71v-10l22-12z" />
        <path
          className="emblem-cut"
          d="M94 70h12v11h11v12h-11v11H94V93H83V81h11z"
        />
        <path d="M100 22c8 11 13 18 13 24a13 13 0 0 1-26 0c0-6 5-13 13-24z" />
      </>
    ),
  },
  timeglass: {
    behind: (
      <>
        <circle
          cx="100"
          cy="100"
          r="86"
        />
        {rays(12, 72, 86)}
      </>
    ),
    front: (
      <>
        <path d="M58 40h84v14H58zM58 146h84v14H58z" />
        <path d="M66 54h68c0 24-18 34-28 46 10 12 28 22 28 46H66c0-24 18-34 28-46-10-12-28-22-28-46z" />
        <path
          className="emblem-cut"
          d="M80 68h40c-4 11-13 17-20 25-7-8-16-14-20-25zM100 112l24 26H76z"
        />
      </>
    ),
  },
  loom: {
    behind: rays(24, 80, 92),
    front: (
      <>
        <path d="M54 34h92v12H54zM54 154h92v12H54z" />
        <path d="M68 46h8v108h-8zM96 46h8v108h-8zM124 46h8v108h-8z" />
        <path
          className="emblem-cut"
          d="M46 82c18-14 36-14 54 0s36 14 54 0v14c-18 14-36 14-54 0s-36-14-54 0zM46 112c18-14 36-14 54 0s36 14 54 0v14c-18 14-36 14-54 0s-36-14-54 0z"
        />
      </>
    ),
  },
  heart: {
    behind: (
      <>
        <ellipse
          cx="100"
          cy="100"
          rx="92"
          ry="34"
          transform="rotate(-28 100 100)"
        />
        <ellipse
          cx="100"
          cy="100"
          rx="92"
          ry="34"
          transform="rotate(28 100 100)"
        />
      </>
    ),
    front: (
      <>
        <path d="M100 164C62 136 36 112 36 82a34 34 0 0 1 64-16 34 34 0 0 1 64 16c0 30-26 54-64 82z" />
        <path
          className="emblem-cut"
          d="M44 96h32l10-24 16 46 12-32 7 10h35v10h-41l-3-4-12 34-16-46-4 16H44z"
        />
      </>
    ),
  },
};

function Emblem({ emblem }: { emblem: EmblemName | BossEmblemName }) {
  const { behind, front } = ART[emblem];
  return (
    <svg
      className="class-emblem"
      viewBox="0 0 200 200"
      aria-hidden="true"
    >
      <g className="emblem-behind">{behind}</g>
      <g className="emblem-front">{front}</g>
    </svg>
  );
}

export const ClassEmblem = ({ emblem }: { emblem: EmblemName }) => <Emblem emblem={emblem} />;
export const BossEmblem = ({ emblem }: { emblem: BossEmblemName }) => <Emblem emblem={emblem} />;
