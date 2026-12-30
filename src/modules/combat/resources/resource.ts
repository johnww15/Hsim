import type { z } from 'zod';
import type { ResourceSettings, Unit } from '../../entities';
import type { Context } from '../../simulation';
import type { CombatState } from '../types/state';

/** What a bar shows for a resource. */
export interface Meter {
  value: number;
  max: number;
  /** In place of the value out of the maximum. */
  text?: string;
}

/** Everything one kind of resource needs to say about itself. */
export interface ResourceDefinition {
  name: string;
  /** What a unit declares to have it. Left out for one every unit has. */
  settings?: z.ZodType<ResourceSettings>;
  /** What a unit with these settings starts with. */
  start?(settings: ResourceSettings): number;
  /** Whether the unit cannot pay this much. Left out for one that can always be paid. */
  isShort?(unit: Unit, cost: number): boolean;
  pay(context: Context<CombatState>, unit: Unit, cost: number, abilityId: string): void;
  /** Gives some back, in the holder's favour. */
  restore?(context: Context<CombatState>, unit: Unit, amount: number, effectId: string): void;
  /** For the tooltip of an ability that restores it. */
  describeRestore?(howMuch: string): string;
  /** Run once a second on a living holder. */
  everySecond?(context: Context<CombatState>, unit: Unit): void;
  meter?(unit: Unit): Meter;
}

export function recordChange(
  context: Context<CombatState>,
  unit: Unit,
  resource: string,
  effectId: string,
  amount: number,
): void {
  const change = { targetId: unit.id, resource, effectId, amount };
  context.state.events.push({ type: 'resourceChanged', time: context.now, ...change });
}
