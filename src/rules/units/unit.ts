/**
 * The group is every ally in the fight, the player included, however many there
 * are: all five today, and all ten or twenty in a larger fight. It never means a
 * part of them. Use "group" for this in code and on screen, not "party" or
 * "raid". An attack that hits all of them "hits everyone".
 */
type Team = 'group' | 'enemy';

/** What a unit of the group does in a fight. */
export const ROLES = ['tank', 'healer', 'ranged', 'melee'] as const;

export type Role = (typeof ROLES)[number];

/** The sizes the grid can be, in squares along each side. All are odd, so there is a middle. */
export const GRID_SIZES = [3, 5, 7] as const;

export type GridSize = (typeof GRID_SIZES)[number];

export const DEFAULT_GRID_SIZE: GridSize = 5;

/** A square on the grid, counted from the top left. */
export interface Position {
  x: number;
  y: number;
}

/** A cast in progress. */
export interface Cast {
  abilityId: string;
  targetId: string;
  startedAt: number;
  endsAt: number;
  /** The landing, or the next tick of a channel. */
  eventId: number;
  channelled: boolean;
  stopsOnMove: boolean;
}

/** A press made just before the unit was free, waiting to be cast. */
interface QueuedCast {
  abilityId: string;
  targetId: string;
  eventId: number;
}

export type StatusKind =
  | 'shield'
  | 'healOverTime'
  | 'damageOverTime'
  | 'buff'
  | 'debuff'
  | 'spread'
  | 'weave'
  | 'charge'
  | 'healAbsorb';

/** What one spell readies for the next. */
export const WEAVES = ['threaded', 'swift', 'strong', 'guarded', 'branching'] as const;

export type Weave = (typeof WEAVES)[number];

/** A resource given to the caster, named by its id. */
export interface Refund {
  resource: string;
  amount: number;
}

/** A heal waiting on a unit for it to take damage, which then moves on to another. */
export interface Charge {
  heal: number;
  /** How many more times it heals, counting the one it is waiting to give. */
  jumps: number;
  /** The share of anything spare that becomes a shield. */
  spareShare?: number;
}

export type ModifiableStat = 'damageDealt' | 'damageTaken' | 'healingReceived';

/** Multiplies one of a unit's numbers while the effect holding it lasts. */
export interface Modifier {
  stat: ModifiableStat;
  multiplier: number;
}

/** Something timed that sits on a unit. */
export interface StatusEffect {
  /** What applied it. A unit holds one of each id and kind. */
  id: string;
  kind: StatusKind;
  sourceId: string;
  /** What it has left to give: damage a shield can take, or healing or damage still to come. */
  remaining: number;
  /** Never, for an effect without a duration. */
  expiresAt: number;
  /** Full length, to show how much of it has passed. Infinity without a duration. */
  durationMs: number;
  /** Can be taken off by a dispel. */
  dispellable: boolean;
  modifier?: Modifier;
  /** For a held weave, what it does to the next spell. */
  weave?: Weave;
  /** For a heal waiting for damage. */
  charge?: Charge;
  /** For a shield that pays its caster back once it is used up. */
  refund?: Refund;
  /** The scheduled tick or expiry. */
  eventId: number;
}

/** The numbers a resource is set up with, such as a maximum. */
export type ResourceSettings = Record<string, number>;

export interface ResourceState {
  amount: number;
  settings: ResourceSettings;
}

export interface Unit {
  id: string;
  name: string;
  team: Team;
  /** Left out for enemies. */
  role?: Role;
  position: Position;
  health: number;
  maxHealth: number;
  /** What the unit casts from, by resource id. */
  resources: Record<string, ResourceState>;
  casting: Cast | null;
  queued: QueuedCast | null;
  effects: StatusEffect[];
  /** When each ability with its own cooldown is ready again. */
  cooldowns: Record<string, number>;
  /** Simulation time at which the global cooldown ends. */
  gcdEndsAt: number;
}

interface UnitSetup {
  id: string;
  name: string;
  team: Team;
  role?: Role;
  maxHealth: number;
}

/** A unit starts in the middle of the grid. */
export function createUnit(setup: UnitSetup, gridSize: GridSize = DEFAULT_GRID_SIZE): Unit {
  const middle = Math.floor(gridSize / 2);
  return {
    ...setup,
    position: { x: middle, y: middle },
    health: setup.maxHealth,
    // Filled in by whoever knows the resources.
    resources: {},
    casting: null,
    queued: null,
    effects: [],
    cooldowns: {},
    gcdEndsAt: 0,
  };
}

export function isAlive(unit: Unit): boolean {
  return unit.health > 0;
}
