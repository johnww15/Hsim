import { STRAIN_ID, type CombatEvent } from '@/rules/combat';

export interface LogContext {
  unitName: (id: string) => string;
  /** Names an ability or an attack. */
  actionName: (id: string) => string;
  /** Abilities that are channelled, whose start is worth a line. */
  channelledIds: ReadonlySet<string>;
  /** Constant damage, left out so the rest can be read. */
  steadyIds: ReadonlySet<string>;
}

export interface LogEntry {
  time: number;
  text: string;
}

const REMOVED = { expired: 'runs out', consumed: 'is used up', dispelled: 'is removed' };

/** One event in words, or nothing if it is not worth a line. */
function describe(event: CombatEvent, context: LogContext): string | null {
  const { unitName: unit, actionName: action, steadyIds, channelledIds } = context;
  const whole = Math.round;
  switch (event.type) {
    case 'damage':
      if (steadyIds.has(event.effectId)) {
        return null;
      }
      return `${action(event.effectId)} hits ${unit(event.targetId)} for ${whole(event.amount)}`;
    case 'healing': {
      const over = event.overheal > 0 ? ` (${whole(event.overheal)} over)` : '';
      return `${action(event.effectId)} heals ${unit(event.targetId)} for ${whole(event.effective)}${over}`;
    }
    case 'healAbsorbed':
      return `${action(event.effectId)} heals off ${whole(event.amount)} of ${action(event.absorbId)} on ${unit(event.targetId)}`;
    case 'absorbed':
      if (steadyIds.has(event.attackId)) {
        return null;
      }
      return `${action(event.effectId)} absorbs ${whole(event.amount)} of ${action(event.attackId)} for ${unit(event.targetId)}`;
    case 'castStarted':
      return channelledIds.has(event.abilityId) ? `${action(event.abilityId)} starts` : null;
    case 'castFinished':
      return channelledIds.has(event.abilityId)
        ? `${action(event.abilityId)} finishes`
        : `${action(event.abilityId)} cast on ${unit(event.targetId)}`;
    case 'castCancelled':
      return `${action(event.abilityId)} is interrupted`;
    case 'castRejected':
      return `${action(event.abilityId)} is refused`;
    case 'effectApplied':
      // A weave comes and goes with almost every spell.
      if (event.kind === 'weave') {
        return null;
      }
      return `${unit(event.targetId)} gains ${action(event.effectId)}`;
    case 'effectRemoved':
      // A death says enough, and a refresh is followed by the new effect.
      if (event.reason === 'death' || event.reason === 'refreshed' || event.kind === 'weave') {
        return null;
      }
      return `${action(event.effectId)} on ${unit(event.targetId)} ${REMOVED[event.reason]}`;
    case 'healthLost':
      // Strain takes its share every second, too often to list.
      return event.effectId === STRAIN_ID
        ? null
        : `${action(event.effectId)} costs ${unit(event.targetId)} ${whole(event.amount)} health`;
    case 'healthMoved':
      return `${action(event.effectId)} moves ${whole(event.amount)} health from ${unit(event.fromId)} to ${unit(event.targetId)}`;
    case 'death':
      return `${unit(event.targetId)} dies`;
    case 'pool': {
      const [did, failed] =
        event.kind === 'soak' ? ['You soak', 'You miss'] : ['You avoid', 'You stand in'];
      return `${event.handled ? did : failed} ${action(event.effectId)}`;
    }
    case 'enraged':
      return 'The boss is enraged';
    case 'abilityPaid':
    case 'resourceChanged':
    case 'moved':
      return null;
  }
}

/** What happened, oldest first. */
export function combatLog(events: readonly CombatEvent[], context: LogContext): LogEntry[] {
  return events.flatMap((event) => {
    const text = describe(event, context);
    return text === null ? [] : [{ time: event.time, text }];
  });
}
