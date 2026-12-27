export const LIFECYCLE_STATES = [
  'initialised',
  'ready',
  'running',
  'paused',
  'completed',
  'failed',
  'resetting',
] as const;

export type LifecycleState = (typeof LIFECYCLE_STATES)[number];

export function isFinished(state: LifecycleState): boolean {
  return state === 'completed' || state === 'failed';
}
