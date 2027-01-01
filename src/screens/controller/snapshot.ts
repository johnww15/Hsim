import type { Ability } from '../../rules/casting';
import type { CombatEvent, CombatState, Pool, RejectionReason } from '../../rules/combat';
import {
  pressesIn,
  skippedCasts,
  type Attempt,
  type Encounter,
  type FightAction,
  type Press,
  type Refusal,
} from '../../rules/fight';
import type { Unit } from '../../rules/units';
import type { LifecycleState, Simulation } from '../../rules/clock';
import type { ActionBar } from '../../browser/saving/barStore';
import type { GridChoice } from '../../browser/saving/gridStore';

/** A pool that has just landed, and whether the player dealt with it. */
export type Landing = Extract<CombatEvent, { type: 'pool' }>;

/** How long a landing stays in view, in real time, for the screen to show it. */
const LANDING_SHOWN_MS = 600;

/** A copy of the fight for the screen to draw. It never changes once made. */
export interface FightSnapshot {
  status: LifecycleState;
  now: number;
  speed: number;
  units: Record<string, Unit>;
  enraged: boolean;
  pools: Pool[];
  landings: Landing[];
  /** The latest refused cast, so the screen can say why. */
  rejection: { time: number; reason: RejectionReason } | null;
  /** The encounter being shown, which during a replay is the saved one. */
  encounter: Encounter;
  replaying: boolean;
  canReplay: boolean;
  /** The healer class in view: the chosen one, or the one a replay was played with. */
  classId: string;
  /** Every ability of that class, whatever is on the bar. */
  abilities: Ability[];
  /** The player's action bar. Its abilities make up the next round. */
  bar: ActionBar;
  /** The boss chosen for the next round. */
  bossId: string;
  /** Mechanics the player has switched off for the next round. */
  off: readonly string[];
  /** The grid chosen for the next round. */
  grid: GridChoice;
  /** Casts from the replayed attempt that were no longer possible. */
  skipped: Refusal[];
  /** Every press of the replayed attempt, past and still to come. */
  presses: Press[];
}

/** What the results screen is worked out from. */
export interface FightReport {
  events: readonly CombatEvent[];
  encounter: Encounter;
  /** Every ability, so a replay of another setup can still be named. */
  abilities: Ability[];
}

/** The parts of a snapshot the simulation does not hold. */
type Around = Pick<
  FightSnapshot,
  'speed' | 'encounter' | 'canReplay' | 'classId' | 'bossId' | 'abilities' | 'bar' | 'off' | 'grid'
> & {
  replayed: Attempt | null;
};

export function takeSnapshot(
  simulation: Simulation<CombatState, FightAction>,
  { replayed, ...around }: Around,
): FightSnapshot {
  const { units, events, enraged, pools } = simulation.state;
  const refused = events.findLast((event) => event.type === 'castRejected');
  return {
    ...around,
    status: simulation.status,
    now: simulation.now,
    enraged,
    pools: [...pools],
    // A faster replay covers more fight time in the same real time.
    landings: events.filter(
      (event): event is Landing =>
        event.type === 'pool' && simulation.now - event.time < LANDING_SHOWN_MS * around.speed,
    ),
    units: Object.fromEntries(
      Object.entries(units).map(([id, unit]) => [
        id,
        {
          ...unit,
          cooldowns: { ...unit.cooldowns },
          effects: unit.effects.map((effect) => ({ ...effect })),
        },
      ]),
    ),
    rejection: refused ? { time: refused.time, reason: refused.reason } : null,
    replaying: replayed !== null,
    skipped: replayed ? skippedCasts(replayed, events) : [],
    presses: replayed ? pressesIn(replayed) : [],
  };
}
