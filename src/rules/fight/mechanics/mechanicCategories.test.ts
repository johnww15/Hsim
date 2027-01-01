import { describe, expect, it } from 'vitest';
import { firstFight } from '@/content';
import { categoryOf } from './mechanicCategories';
import { encounterSchema } from '@/rules/fight/schema';

const named = (id: string) => firstFight.mechanics.find((entry) => entry.id === id)!;

describe('mechanic categories', () => {
  it('sorts a pool under the grid and anything else under attacks', () => {
    expect(categoryOf(named('rift')).id).toBe('grid');
    expect(categoryOf(named('crush')).id).toBe('attacks');
  });

  it('lets a mechanic with no pool say it belongs to the grid', () => {
    expect(categoryOf({ ...named('crush'), category: 'grid' }).needsGrid).toBe(true);
  });

  it('refuses a pool that claims to need no grid', () => {
    const mechanics = [{ ...named('rift'), category: 'attacks' }];
    const result = encounterSchema.safeParse({ ...firstFight, mechanics });

    expect(result.error?.message).toContain('A pool needs the grid');
  });
});
