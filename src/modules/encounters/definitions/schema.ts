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

/**
 * A named attack the player can learn and prepare for. Constant damage belongs
 * in `attacks` instead.
 */
const scriptedSchema = z
  .strictObject({
    id,
    name: z.string().min(1),
    sourceId: id,
    firstMs: z.int().positive(),
    everyMs: z.int().positive(),
    targetIds: z.array(id).min(1),
    /** Hit every target each time, or one of them: taking turns or at random. */
    pick: z.enum(['all', 'inTurn', 'random']),
    /** Left off the timeline, so the player has to react to it. */
    hidden: z.boolean().optional(),
    /** How far either side of its usual time it can happen. */
    jitterMs: z.int().positive().optional(),
    hit: z.int().positive().optional(),
    debuff: z
      .strictObject({
        amount: z.int().positive(),
        everyMs: z.int().positive(),
        durationMs: z.int().positive(),
      })
      .refine((debuff) => debuff.durationMs % debuff.everyMs === 0, {
        message: 'durationMs must be a whole number of ticks',
        path: ['durationMs'],
      })
      .optional(),
  })
  .refine((entry) => entry.hit !== undefined || entry.debuff !== undefined, {
    message: 'Needs a hit, a debuff or both',
  })
  // The timeline would show the wrong time for an attack that moves.
  .refine((entry) => entry.jitterMs === undefined || entry.hidden === true, {
    message: 'Only a hidden attack can vary its timing',
    path: ['jitterMs'],
  })
  .refine(
    ({ jitterMs = 0, firstMs, everyMs }) => jitterMs < firstMs && jitterMs * 2 < everyMs,
    { message: 'Too large for the timing', path: ['jitterMs'] },
  );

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
    /** Optional so older saved attempts still load. */
    script: z.array(scriptedSchema).optional(),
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

    // Effects are told apart by id, so a debuff must not share one with an ability.
    const usedIds = new Set(abilityIds);
    encounter.script?.forEach((entry, i) => {
      if (usedIds.has(entry.id)) problem(`Duplicate id "${entry.id}"`, ['script', i, 'id']);
      usedIds.add(entry.id);
      mustExist(entry.sourceId, ['script', i, 'sourceId']);
      entry.targetIds.forEach((unitId, j) => mustExist(unitId, ['script', i, 'targetIds', j]));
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
