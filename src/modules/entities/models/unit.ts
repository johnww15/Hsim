export type Team = 'party' | 'enemy';

/** Squares along each side of the grid a unit can stand on. */
export const GRID_SIZE = 3;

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
export interface QueuedCast {
  abilityId: string;
  targetId: string;
  eventId: number;
}

export type StatusKind = 'shield' | 'healOverTime' | 'damageOverTime' | 'buff' | 'debuff';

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
  /** The scheduled tick or expiry. */
  eventId: number;
}

export interface Unit {
  id: string;
  name: string;
  team: Team;
  position: Position;
  health: number;
  maxHealth: number;
  mana: number;
  maxMana: number;
  manaPerSecond: number;
  casting: Cast | null;
  queued: QueuedCast | null;
  effects: StatusEffect[];
  /** When each ability with its own cooldown is ready again. */
  cooldowns: Record<string, number>;
  /** Simulation time at which the global cooldown ends. */
  gcdEndsAt: number;
}

export interface UnitSetup {
  id: string;
  name: string;
  team: Team;
  maxHealth: number;
  maxMana: number;
  manaPerSecond: number;
}

export function createUnit(setup: UnitSetup): Unit {
  return {
    ...setup,
    position: { x: Math.floor(GRID_SIZE / 2), y: Math.floor(GRID_SIZE / 2) },
    health: setup.maxHealth,
    mana: setup.maxMana,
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
