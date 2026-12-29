import type { Context, Rules } from '../types/rules';

export interface TestState {
  health: number;
  log: string[];
}

export type TestAction = { type: 'heal' };

/** A tiny fight for tests: random hits every second, and a heal that lands later. */
export const testRules: Rules<TestState, TestAction> = {
  createState: () => ({ health: 100, log: [] }),
  start(context) {
    scheduleHit(context);
  },
  applyAction(context) {
    context.schedule(500, () => {
      context.state.health += 10 + Math.floor(context.random() * 5);
      context.state.log.push(`${context.now} heal ${context.state.health}`);
    });
  },
};

function scheduleHit(context: Context<TestState>): void {
  context.schedule(1000, () => {
    context.state.health -= 10 + Math.floor(context.random() * 20);
    context.state.log.push(`${context.now} hit ${context.state.health}`);
    if (context.state.health <= 0) {
      context.end('failed');
    } else {
      scheduleHit(context);
    }
  });
}
