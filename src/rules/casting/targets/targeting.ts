import type { CombatState } from '@/rules/combat';
import { isAlive, type Unit } from '@/rules/units';
import type { Ability } from '@/rules/casting/schema';

/** For a group ability the caster stands for the whole team. */
const aimsAtCaster = (ability: Ability) => ability.target === 'self' || ability.target === 'group';

export const teamOf = (units: CombatState['units'], sourceId: string) =>
  Object.values(units).filter((unit) => unit.team === units[sourceId]!.team && isAlive(unit));

/** The units an ability is aimed at. */
export const aimedBy = (
  units: CombatState['units'],
  ability: Ability,
  source: Unit,
  target: Unit,
) => (ability.target === 'group' ? teamOf(units, source.id) : [target]);

export function isValidTarget(
  source: Unit,
  target: Unit | undefined,
  ability: Ability,
): target is Unit {
  if (!target || !isAlive(target)) {
    return false;
  }
  if (aimsAtCaster(ability)) {
    return target.id === source.id;
  }
  return (ability.target === 'ally') === (source.team === target.team);
}

/**
 * Who a press is aimed at. One that needs no target ignores the selection, and
 * an attack finds an enemy by itself unless one is selected.
 */
export function targetOf(
  units: CombatState['units'],
  ability: Ability,
  sourceId: string,
  selectedId: string,
): string {
  if (aimsAtCaster(ability)) {
    return sourceId;
  }
  const source = units[sourceId];
  if (ability.target !== 'enemy' || !source || isValidTarget(source, units[selectedId], ability)) {
    return selectedId;
  }
  const enemy = Object.values(units).find((unit) => isValidTarget(source, unit, ability));
  return enemy?.id ?? selectedId;
}
