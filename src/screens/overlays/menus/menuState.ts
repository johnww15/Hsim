import type { FightSnapshot } from '@/screens/controller/fightController';

/** The parts of a snapshot the dialogs show. None of them changes as a fight runs. */
export const menuState = (snapshot: FightSnapshot) => {
  const { status, encounter, replaying, classId, speed, grid, off } = snapshot;
  return { status, encounter, replaying, classId, speed, grid, off };
};
