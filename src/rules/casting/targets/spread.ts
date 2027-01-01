import { takeSpread, type CombatState } from '@/rules/combat';
import { isAlive, type Unit } from '@/rules/units';
import type { Context } from '@/rules/clock';
import type { Ability } from '@/rules/casting/schema';

/**
 * The further allies a spread carries a heal over time on one ally to: picked at
 * random from those who do not have this one from the caster.
 */
export function spreadTo(
  context: Context<CombatState>,
  { sourceId, targetId }: { sourceId: string; targetId: string },
  ability: Ability,
): Unit[] {
  const heals = ability.effects.some((effect) => effect.type === 'healOverTime');
  // One aimed at the group already reaches everyone, so the spread is kept.
  if (ability.target !== 'ally' || !heals) {
    return [];
  }
  const { units } = context.state;
  let wanted = (ability.extraTargets ?? 0) + takeSpread(context, sourceId);
  const free = Object.values(units).filter(
    (unit) =>
      unit.team === units[sourceId]!.team &&
      unit.id !== targetId &&
      isAlive(unit) &&
      !unit.effects.some((effect) => effect.id === ability.id && effect.sourceId === sourceId),
  );
  const picked: Unit[] = [];
  // Fewer if there are not that many without it.
  for (; wanted > 0 && free.length > 0; wanted--) {
    picked.push(...free.splice(Math.floor(context.random() * free.length), 1));
  }
  return picked;
}
