import { z } from 'zod';
import { abilitySchema } from '../../abilities';

const id = z.string().min(1);

const unitSchema = z.strictObject({
  id,
  name: z.string().min(1),
  team: z.enum(['party', 'enemy']),
  maxHealth: z.int().positive(),
  maxMana: z.int().nonnegative(),
  manaPerSecond: z.int().nonnegative(),
});

/** Damage one unit deals to another at a fixed interval. */
const attackSchema = z.strictObject({
  sourceId: id,
  targetId: id,
  everyMs: z.int().positive(),
  amount: z.int().positive(),
});

export const encounterSchema = z
  .strictObject({
    gcdMs: z.int().nonnegative(),
    queueWindowMs: z.int().nonnegative(),
    healerId: id,
    /** The fight is lost when any of these units dies. */
    mustSurvive: z.array(id).min(1),
    units: z.array(unitSchema).min(2),
    abilities: z.array(abilitySchema).min(1),
    attacks: z.array(attackSchema),
    /** After this long, enemies hit harder. Optional so older saved attempts still load. */
    enrage: z
      .strictObject({ afterMs: z.int().positive(), damageMultiplier: z.int().min(2) })
      .optional(),
  })
  .superRefine((encounter, context) => {
    const problem = (message: string, path: (string | number)[]) =>
      context.addIssue({ code: 'custom', message, path });

    const unitIds = new Set<string>();
    encounter.units.forEach((unit, i) => {
      if (unitIds.has(unit.id)) problem(`Duplicate unit id "${unit.id}"`, ['units', i, 'id']);
      unitIds.add(unit.id);
    });

    const abilityIds = new Set<string>();
    encounter.abilities.forEach((ability, i) => {
      if (abilityIds.has(ability.id)) {
        problem(`Duplicate ability id "${ability.id}"`, ['abilities', i, 'id']);
      }
      abilityIds.add(ability.id);
    });

    const mustExist = (unitId: string, path: (string | number)[]) => {
      if (!unitIds.has(unitId)) problem(`No unit has the id "${unitId}"`, path);
    };
    mustExist(encounter.healerId, ['healerId']);
    encounter.mustSurvive.forEach((unitId, i) => mustExist(unitId, ['mustSurvive', i]));
    encounter.attacks.forEach((attack, i) => {
      mustExist(attack.sourceId, ['attacks', i, 'sourceId']);
      mustExist(attack.targetId, ['attacks', i, 'targetId']);
    });

    if (!encounter.units.some((unit) => unit.team === 'enemy')) {
      problem('An encounter needs at least one enemy', ['units']);
    }
  });

export type Encounter = z.infer<typeof encounterSchema>;

export function parseEncounter(data: unknown): Encounter {
  const result = encounterSchema.safeParse(data);
  if (!result.success) throw new Error(`Invalid encounter:\n${z.prettifyError(result.error)}`);
  return result.data;
}
