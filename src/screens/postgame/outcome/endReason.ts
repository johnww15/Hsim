import { isAlive } from '../../../rules/units';
import type { FightSnapshot } from '../../controller/fightController';

/** One line saying what decided a finished fight. */
export function endReason({ status, encounter, units, enraged }: FightSnapshot): string {
  const enemies = Object.values(units).filter((unit) => unit.team === 'enemy');
  const enemy = enemies.length === 1 ? `the ${enemies[0]!.name.toLowerCase()}` : 'the enemies';
  if (status === 'completed') {
    return `You successfully killed ${enemies.length === 1 ? enemy : 'every enemy'}!`;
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
