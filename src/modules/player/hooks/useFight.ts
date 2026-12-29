import { useEffect, useSyncExternalStore } from 'react';
import type { FightController, FightSnapshot } from '../controller/fightController';

/** Drives the fight from the browser's frame clock and returns what to draw. */
export function useFight(controller: FightController): FightSnapshot {
  useEffect(() => {
    let previous: number | null = null;
    let request = requestAnimationFrame(function loop(time) {
      if (previous !== null) {
        controller.frame(time - previous);
      }
      previous = time;
      request = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(request);
  }, [controller]);

  return useSyncExternalStore(controller.subscribe, controller.getSnapshot);
}
