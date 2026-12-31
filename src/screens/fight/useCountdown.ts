import { useEffect, useState } from 'react';

const FROM = 3;

/**
 * Counts 3, 2, 1 before a fight, calls `onDone`, and leaves "Start" up for one count more.
 * With no length given for a count, `onDone` is called at once.
 */
export function useCountdown(stepMs: number, onDone: () => void) {
  /** 0 is "Start". Null when there is nothing to show. */
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    if (count === null) {
      return;
    }
    const timer = setTimeout(() => {
      if (count === 1) {
        onDone();
      }
      setCount(count === 0 ? null : count - 1);
    }, stepMs);
    return () => clearTimeout(timer);
  }, [count, stepMs, onDone]);

  return {
    count,
    /** The fight is laid out and has not begun. */
    counting: count !== null && count > 0,
    begin: () => (stepMs > 0 ? setCount(FROM) : onDone()),
  };
}
