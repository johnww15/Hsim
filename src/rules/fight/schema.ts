import { z } from 'zod';
import { abilitySchema, effectListSchema } from '@/rules/casting';
import { costsOf, needsSettings, POOL_KINDS, resourceSettingsSchema } from '@/rules/combat';
import { DEFAULT_GRID_SIZE, GRID_SIZES, ROLES } from '@/rules/units';
import { CATEGORY_IDS, categoryOf } from './mechanics/mechanicCategories';
import { MECHANIC_THREATS } from './mechanics/mechanicThreats';

const id = z.string().min(1);

/**
 * How hard one use of an attack is, for the ring round its icon. Judged by the health it takes
 * from whoever it hits, in all: hard is half or more, medium a quarter to half, light less.
 */
const SEVERITIES = ['light', 'medium', 'hard'] as const;

export type Severity = (typeof SEVERITIES)[number];

const unitSchema = z.strictObject({
  id,
  name: z.string().min(1),
  team: z.enum(['group', 'enemy']),
  /** Shown on the unit's frame. Attacks aimed at the tank are also warned about differently. */
  role: z.enum(ROLES).optional(),
  maxHealth: z.int().positive(),
  /** What the unit casts from. */
  resources: resourceSettingsSchema.optional(),
});

/**
 * Something a unit does on a timer: a named attack to prepare for, a surprise,
 * or the steady damage both sides deal.
 */
const mechanicSchema = z
  .strictObject({
    id,
    name: z.string().min(1),
    /**
     * What it does, for a player deciding whether to leave it in. It says how hard with the same
     * word as `severity`: Light, Medium or Hard, not big, heavy or huge. To keep it short, write
     * "DoT" and "ally", not "damage over time" and "member".
     */
    description: z.string().optional(),
    severity: z.enum(SEVERITIES).optional(),
    sourceId: id,
    firstMs: z.int().positive(),
    everyMs: z.int().positive(),
    targetIds: z.array(id).min(1),
    /**
     * Hit every target each time, or one of them: taking turns, at random, or at random but never
     * the one it picked last.
     */
    pick: z.enum(['all', 'inTurn', 'random', 'randomNoRepeat']),
    /** Where it is listed, when a pool or the lack of one does not say. */
    category: z.enum(CATEGORY_IDS).optional(),
    /** The player can turn it off before a round. */
    /** What it puts the healer up against, for the boss's ratings. */
    threats: z.array(z.enum(MECHANIC_THREATS)).optional(),
    switchable: z.boolean().optional(),
    /**
     * Damage that never stops. It is off the timeline, left out of the log and
     * graph, and cannot be switched off.
     */
    steady: z.boolean().optional(),
    /** A surprise: left off the timeline. */
    hidden: z.boolean().optional(),
    /** How far either side of its usual time it can happen. */
    jitterMs: z.int().positive().optional(),
    /** The same effects abilities are made of. */
    effects: effectListSchema,
    /**
     * Marks squares of the grid ahead of each use. The effects then depend on
     * where the healer stands as it lands.
     */
    pool: z
      .strictObject({
        kind: z.enum(POOL_KINDS),
        warnMs: z.int().positive(),
        /**
         * Squares on a 3 by 3 grid. A pool to avoid covers the same share of a
         * larger one. At least one square is always left free.
         */
        squares: z.int().min(1).max(8),
      })
      .optional(),
    /** Makes each use a burst: it keeps hitting, from the start, for this long. */
    burst: z
      .strictObject({ durationMs: z.int().positive(), hitEveryMs: z.int().positive() })
      .optional(),
  })
  .refine(({ pool, burst }) => !pool || !burst, {
    message: 'A pool cannot also be a burst',
    path: ['pool'],
  })
  .refine((entry) => !entry.pool || categoryOf(entry).needsGrid, {
    message: 'A pool needs the grid',
    path: ['category'],
  })
  // The warning has to fit before the first use and between uses.
  .refine(
    ({ pool, firstMs, everyMs, jitterMs = 0 }) =>
      !pool || (pool.warnMs < firstMs - jitterMs && pool.warnMs < everyMs - jitterMs * 2),
    { message: 'Too long a warning for the timing', path: ['pool', 'warnMs'] },
  )
  .refine(({ burst }) => !burst || burst.durationMs % burst.hitEveryMs === 0, {
    message: 'A burst must last a whole number of hits',
    path: ['burst', 'durationMs'],
  })
  // Two uses of the same burst must not run into each other.
  .refine(
    ({ burst, everyMs, jitterMs = 0 }) => !burst || burst.durationMs <= everyMs - jitterMs * 2,
    {
      message: 'A burst must end before the next one starts',
      path: ['burst', 'durationMs'],
    },
  )
  .refine(({ steady, switchable }) => !steady || !switchable, {
    message: 'A steady attack cannot be switched off',
    path: ['switchable'],
  })
  // The timeline would show the wrong time for an attack that moves.
  .refine((entry) => entry.jitterMs === undefined || entry.hidden === true, {
    message: 'Only a hidden attack can vary its timing',
    path: ['jitterMs'],
  })
  .refine(({ jitterMs = 0, firstMs, everyMs }) => jitterMs < firstMs && jitterMs * 2 < everyMs, {
    message: 'Too large for the timing',
    path: ['jitterMs'],
  });

export const encounterSchema = z
  .strictObject({
    gcdMs: z.int().nonnegative(),
    queueWindowMs: z.int().nonnegative(),
    /** Squares along each side. The player can change it before a round. */
    gridSize: z.literal(GRID_SIZES).default(DEFAULT_GRID_SIZE),
    /** Set when the player turns the grid off: there is nowhere to move. */
    noGrid: z.boolean().optional(),
    healerId: id,
    /** The healer class the player set up. Left out in a fight as written. */
    classId: z.string().optional(),
    /** The fight is lost when any of these units dies. */
    mustSurvive: z.array(id).min(1),
    units: z.array(unitSchema).min(2),
    abilities: z.array(abilitySchema).min(1),
    mechanics: z.array(mechanicSchema),
    /** After this long, enemies hit harder. */
    enrage: z
      .strictObject({ afterMs: z.int().positive(), damageMultiplier: z.int().min(2) })
      .optional(),
  })
  .superRefine((encounter, context) => {
    const problem = (message: string, path: (string | number)[]) =>
      context.addIssue({ code: 'custom', message, path });

    const unitIds = new Set<string>();
    encounter.units.forEach((unit, i) => {
      if (unitIds.has(unit.id)) {
        problem(`Duplicate unit id "${unit.id}"`, ['units', i, 'id']);
      }
      unitIds.add(unit.id);
    });

    const abilityIds = new Set<string>();
    encounter.abilities.forEach((ability, i) => {
      if (abilityIds.has(ability.id)) {
        problem(`Duplicate ability id "${ability.id}"`, ['abilities', i, 'id']);
      }
      abilityIds.add(ability.id);
      const healer = encounter.units.find((unit) => unit.id === encounter.healerId);
      const used = [
        ...costsOf(ability.cost).flatMap(([id, amount]) => (amount > 0 ? [id] : [])),
        ...ability.effects.flatMap((effect) =>
          effect.type === 'restoreResource' ? [effect.resource] : [],
        ),
      ];
      for (const id of used) {
        if (needsSettings(id) && !(healer?.resources as Record<string, unknown>)?.[id]) {
          problem(`The healer has no ${id}`, ['abilities', i]);
        }
      }
    });

    const mustExist = (unitId: string, path: (string | number)[]) => {
      if (!unitIds.has(unitId)) {
        problem(`No unit has the id "${unitId}"`, path);
      }
    };
    mustExist(encounter.healerId, ['healerId']);
    encounter.mustSurvive.forEach((unitId, i) => mustExist(unitId, ['mustSurvive', i]));
    // Effects are told apart by id, so a mechanic must not share one with an ability.
    const usedIds = new Set(abilityIds);
    encounter.mechanics.forEach((entry, i) => {
      if (usedIds.has(entry.id)) {
        problem(`Duplicate id "${entry.id}"`, ['mechanics', i, 'id']);
      }
      usedIds.add(entry.id);
      mustExist(entry.sourceId, ['mechanics', i, 'sourceId']);
      entry.targetIds.forEach((unitId, j) => mustExist(unitId, ['mechanics', i, 'targetIds', j]));
    });

    if (!encounter.units.some((unit) => unit.team === 'enemy')) {
      problem('An encounter needs at least one enemy', ['units']);
    }
  });

export type Encounter = z.infer<typeof encounterSchema>;

export function parseEncounter(data: unknown): Encounter {
  const result = encounterSchema.safeParse(data);
  if (!result.success) {
    throw new Error(`Invalid encounter:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}
