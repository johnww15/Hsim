import { describe, expect, it } from 'vitest';
import { firstFight } from '../../encounters';
import { encounterSchema } from '../../encounters/definitions/schema';

describe('resources', () => {
  it('rejects a cost the healer has no resource for', () => {
    const without = firstFight.units.map((unit) => ({ ...unit, resources: undefined }));
    const result = encounterSchema.safeParse({ ...firstFight, units: without });
    expect(result.error?.message).toContain('The healer has no mana');
  });
});
