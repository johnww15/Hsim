export type Team = 'party' | 'enemy';

/** A cast in progress. */
export interface Cast {
  abilityId: string;
  targetId: string;
  startedAt: number;
  endsAt: number;
  eventId: number;
}

/** A press made just before the unit was free, waiting to be cast. */
export interface QueuedCast {
  abilityId: string;
  targetId: string;
  eventId: number;
}

export type StatusKind = 'shield' | 'healOverTime' | 'damageOverTime';

/** Something timed that sits on a unit. */
export interface StatusEffect {
  /** What applied it. A unit holds one of each id and kind. */
  id: string;
  kind: StatusKind;
  sourceId: string;
  /** What it has left to give: damage a shield can take, or healing or damage still to come. */
  remaining: number;
  expiresAt: number;
  /** The scheduled tick or expiry. */
  eventId: number;
}

export interface Unit {
  id: string;
  name: string;
  team: Team;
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
