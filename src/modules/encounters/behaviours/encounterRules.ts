import { startCast } from '../../abilities';
import { damage, type CombatState } from '../../combat';
import { createUnit, isAlive } from '../../entities';
import type { Context, Rules } from '../../simulation';
import type { Encounter } from '../definitions/schema';

export interface FightAction {
  type: 'cast';
  abilityId: string;
  targetId: string;
}

/** Ends the fight if this moment decided it. A loss takes precedence over a win. */
function checkOutcome(context: Context<CombatState>, encounter: Encounter): void {
  const units = Object.values(context.state.units);
  const lost = encounter.mustSurvive.some((id) => context.state.units[id]?.health === 0);
  if (lost) context.end('failed');
  else if (units.every((unit) => unit.team !== 'enemy' || !isAlive(unit))) context.end('completed');
}

function scheduleAttack(
  context: Context<CombatState>,
  encounter: Encounter,
  attack: Encounter['attacks'][number],
): void {
  context.schedule(attack.everyMs, () => {
    const source = context.state.units[attack.sourceId];
    if (!source || !isAlive(source)) return;
    damage(context, attack.sourceId, attack.targetId, attack.amount);
    scheduleAttack(context, encounter, attack);
    checkOutcome(context, encounter);
  });
}

function scheduleManaRegen(context: Context<CombatState>): void {
  context.schedule(1000, () => {
    for (const unit of Object.values(context.state.units)) {
      if (isAlive(unit)) unit.mana = Math.min(unit.maxMana, unit.mana + unit.manaPerSecond);
    }
    scheduleManaRegen(context);
  });
}

/** Turns an encounter definition into rules the simulation can run. */
export function createEncounterRules(encounter: Encounter): Rules<CombatState, FightAction> {
  const casting = {
    abilities: new Map(encounter.abilities.map((ability) => [ability.id, ability])),
    gcdMs: encounter.gcdMs,
    queueWindowMs: encounter.queueWindowMs,
  };

  return {
    createState: () => ({
      units: Object.fromEntries(encounter.units.map((unit) => [unit.id, createUnit(unit)])),
      events: [],
    }),
    start(context) {
      scheduleManaRegen(context);
      for (const attack of encounter.attacks) scheduleAttack(context, encounter, attack);
    },
    applyAction(context, action) {
      const request = { ...action, sourceId: encounter.healerId };
      startCast(context, request, casting);
      checkOutcome(context, encounter);
    },
  };
}
