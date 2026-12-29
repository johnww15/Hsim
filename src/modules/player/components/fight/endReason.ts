import { isAlive } from '../../../entities';
import type { FightSnapshot } from '../../controller/fightController';

/** One line saying what decided a finished fight. */
export function endReason({ status, encounter, units, enraged }: FightSnapshot): string {
  const enemies = Object.values(units).filter((unit) => unit.team === 'enemy');
  const enemy = enemies.length === 1 ? `the ${enemies[0]!.name.toLowerCase()}` : 'the enemies';
  if (status === 'completed') {
    return enemies.length === 1
      ? `The ${enemies[0]!.name.toLowerCase()} is dead`
      : 'Every enemy is dead';
  }
  if (status !== 'failed') {
    return '';
  }

  const fallen = encounter.mustSurvive.map((id) => units[id]!).find((unit) => !isAlive(unit));
  if (!fallen) {
    return '';
  }
  const who = fallen.id === encounter.healerId ? 'You' : `The ${fallen.name.toLowerCase()}`;
  return `${who} died${enraged ? ` after ${enemy} enraged` : ''}`;
}
