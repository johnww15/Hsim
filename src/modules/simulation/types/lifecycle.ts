export type LifecycleState =
  | 'initialised'
  | 'ready'
  | 'running'
  | 'paused'
  | 'completed'
  | 'failed'
  | 'resetting';

export function isFinished(state: LifecycleState): boolean {
  return state === 'completed' || state === 'failed';
}
