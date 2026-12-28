import { isAlive } from '../../entities';
import type { FightSnapshot } from '../controller/fightController';

/** One line saying what decided a finished fight. */
export function endReason({ status, encounter, units, enraged }: FightSnapshot): string {
  if (status === 'completed') return 'The boss is dead';
  if (status !== 'failed') return '';

  const fallen = encounter.mustSurvive.map((id) => units[id]!).find((unit) => !isAlive(unit));
  if (!fallen) return '';
  const who = fallen.id === encounter.healerId ? 'You' : `The ${fallen.name.toLowerCase()}`;
  return `${who} died${enraged ? ' after the boss enraged' : ''}`;
}
