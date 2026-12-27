export type Team = 'party' | 'enemy';

/** A cast in progress. */
export interface Cast {
  abilityId: string;
  targetId: string;
  startedAt: number;
  endsAt: number;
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
  return { ...setup, health: setup.maxHealth, mana: setup.maxMana, casting: null, gcdEndsAt: 0 };
}

export function isAlive(unit: Unit): boolean {
  return unit.health > 0;
}
