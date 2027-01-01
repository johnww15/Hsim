import { useEffect, useState } from 'react';
import type { FightSnapshot } from '@/screens/controller/fightController';

/**
 * Whether a fight that has just ended is still to be shown as it stood, before its result. With no
 * length given, the result shows at once.
 */
export function useEndHold(status: FightSnapshot['status'], holdMs: number) {
  const ended = status === 'completed' || status === 'failed';
  const [released, setReleased] = useState(false);

  useEffect(() => {
    if (!ended) {
      return;
    }
    const timer = setTimeout(() => setReleased(true), holdMs);
    return () => {
      clearTimeout(timer);
      setReleased(false);
    };
  }, [ended, holdMs]);

  return holdMs > 0 && ended && !released;
}
