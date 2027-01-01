import { describe, expect, it } from 'vitest';
import { createUnit } from '@/rules/units';
import { Simulation, type Context, type Rules } from '@/rules/clock';
import { damage, heal } from '@/rules/combat/health/resolve';
import type { CombatState } from '@/rules/combat/state';
import { applyEffect } from './statusEffects';

const setup = { maxHealth: 1000 };

/** A fight with two units that does whatever `start` says. */
function fight(start: (context: Context<CombatState>) => void) {
  const rules: Rules<CombatState, never> = {
    createState: () => ({
      units: {
        boss: createUnit({ ...setup, id: 'boss', name: 'Boss', team: 'enemy' }),
        tank: createUnit({ ...setup, id: 'tank', name: 'Tank', team: 'group' }),
      },
      events: [],
      enraged: false,
      reacted: 0,
      pools: [],
      gridSize: 3,
    }),
    start,
    applyAction: () => {},
  };
  const simulation = new Simulation(rules, 1);
  simulation.start();
  return simulation;
}

const buff = (stat: 'damageDealt' | 'damageTaken' | 'healingReceived', multiplier: number) => ({
  id: stat,
  kind: 'buff' as const,
  sourceId: 'boss',
  amount: 0,
  modifier: { stat, multiplier },
});

describe('modifiers', () => {
  it('multiplies what is dealt and taken, and lasts only as long as told', () => {
    const simulation = fight((context) => {
      applyEffect(context, 'boss', { ...buff('damageDealt', 2), durationMs: 1000 });
      applyEffect(context, 'tank', { ...buff('damageTaken', 0.25), durationMs: 1000 });
      context.schedule(500, () => damage(context, 'boss', 'tank', 100, 'hit'));
      context.schedule(1500, () => damage(context, 'boss', 'tank', 100, 'hit'));
    });
    simulation.advance(500);
    expect(simulation.state.units['tank']!.health).toBe(950);

    simulation.advance(1000);
    expect(simulation.state.units['tank']!.health).toBe(850);
  });

  it('changes healing received, and one without a duration stays', () => {
    const simulation = fight((context) => {
      applyEffect(context, 'tank', buff('healingReceived', 0.5));
      context.schedule(60_000, () => {
        damage(context, 'boss', 'tank', 500, 'hit');
        heal(context, 'tank', 'tank', 100, 'heal');
      });
    });
    simulation.advance(60_000);

    expect(simulation.state.units['tank']!.health).toBe(550);
  });
});
