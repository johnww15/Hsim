import { z } from 'zod';
import type { ResourceState, Unit } from '@/rules/units';
import type { Context } from '@/rules/clock';
import type { CombatState, RejectionReason } from '@/rules/combat/state';
import { strain } from './strain';
import { health } from './health';
import { RESOURCE_IDS, type ResourceId } from './ids';
import { mana } from './mana';
import type { ResourceDefinition } from './resource';

/** A new resource is a new file, a line here and its id in the list. */
const RESOURCES: Record<ResourceId, ResourceDefinition> = { mana, strain, health };

export type { ResourceId };

/** What an ability costs, by resource. */
export type Cost = Partial<Record<ResourceId, number>>;

const IDS: readonly ResourceId[] = RESOURCE_IDS;

export const resourceOf = (id: ResourceId): ResourceDefinition => RESOURCES[id];

/** Whether a unit has to declare the resource to use it. */
export const needsSettings = (id: ResourceId) => resourceOf(id).settings !== undefined;

/** An optional field for each of some resources. */
const byId = <Value extends z.ZodType>(
  ids: readonly ResourceId[],
  schema: (id: ResourceId) => Value,
) =>
  Object.fromEntries(ids.map((id) => [id, schema(id).optional()])) as Record<
    ResourceId,
    z.ZodOptional<Value>
  >;

export const costSchema = z.strictObject(byId(IDS, () => z.int().nonnegative()));

export const resourceSettingsSchema = z.strictObject(
  byId(IDS.filter(needsSettings), (id) => resourceOf(id).settings!),
);

export const restorableIds = IDS.filter((id) => resourceOf(id).restore);

/** The entries of a cost, with the ids known to be resources. */
export const costsOf = (cost: Cost) => Object.entries(cost) as [ResourceId, number][];

/** Why a unit cannot pay a cost. */
export function shortOf(unit: Unit, cost: Cost): RejectionReason | null {
  for (const [id, amount] of costsOf(cost)) {
    if (resourceOf(id).isShort?.(unit, amount)) {
      return `notEnough:${id}`;
    }
  }
  return null;
}

export function payCost(
  context: Context<CombatState>,
  unit: Unit,
  cost: Cost,
  abilityId: string,
): void {
  for (const [id, amount] of costsOf(cost)) {
    if (amount > 0) {
      resourceOf(id).pay(context, unit, amount, abilityId);
    }
  }
}

/** What a unit starts a fight holding. */
export function startingResources(
  declared: z.infer<typeof resourceSettingsSchema> = {},
): Record<string, ResourceState> {
  return Object.fromEntries(
    Object.entries(declared).map(([id, settings]) => {
      const amount = resourceOf(id as ResourceId).start?.(settings!) ?? 0;
      return [id, { amount, settings: settings! }];
    }),
  );
}

/** Regeneration, draining and whatever else a resource does over time. */
export function tickResources(context: Context<CombatState>): void {
  for (const unit of Object.values(context.state.units)) {
    for (const id of Object.keys(unit.resources) as ResourceId[]) {
      // One resource can kill, which stops the rest.
      if (unit.health > 0) {
        resourceOf(id).everySecond?.(context, unit);
      }
    }
  }
}
