import type { FightReport } from '../controller/fightController';

/** Names for the ids in a fight's events. */
export function namesIn({ encounter, abilities }: FightReport) {
  const units = new Map(encounter.units.map((unit) => [unit.id, unit.name]));
  const actions = new Map<string, string>([['enrage', 'Enrage']]);
  for (const entry of [...abilities, ...encounter.mechanics]) actions.set(entry.id, entry.name);
  return {
    unitName: (id: string) => units.get(id) ?? id,
    actionName: (id: string) => actions.get(id) ?? id,
  };
}

/** Seconds into the fight, to a tenth. */
export const clock = (ms: number) => `${(ms / 1000).toFixed(1)}s`;
