import { describe, expect, it } from 'vitest';
import { createUnit } from '@/rules/units';
import { applyDamage } from './applyDamage';
import { applyHealing } from './applyHealing';

const unit = () => createUnit({ id: 'a', name: 'A', team: 'group', maxHealth: 100 });

describe('damage and healing', () => {
  it('does not take health below zero', () => {
    const target = unit();

    expect(applyDamage(target, 150)).toEqual({ amount: 100, killed: true });
    expect(target.health).toBe(0);
  });

  it('splits healing into effective and overheal', () => {
    const target = unit();
    applyDamage(target, 30);

    expect(applyHealing(target, 50)).toEqual({ effective: 30, overheal: 20 });
  });

  it('cannot heal the dead', () => {
    const target = unit();
    applyDamage(target, 100);

    expect(applyHealing(target, 50)).toEqual({ effective: 0, overheal: 0 });
    expect(target.health).toBe(0);
  });
});
