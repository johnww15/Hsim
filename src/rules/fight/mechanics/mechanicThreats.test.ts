import { describe, expect, it } from 'vitest';
import { silencedThreats } from './mechanicThreats';

const mechanics = [
  { id: 'venom', threats: ['dispelling', 'randomness'] as const },
  { id: 'pool', threats: ['movement', 'randomness'] as const, pool: {} },
];

describe('silenced threats', () => {
  it('silences nothing while everything happens', () => {
    expect([...silencedThreats(mechanics, [], false)]).toEqual([]);
  });

  it('silences a threat only once every mechanic bringing it is gone', () => {
    expect([...silencedThreats(mechanics, ['venom'], false)]).toEqual(['dispelling']);
    expect([...silencedThreats(mechanics, ['venom'], true)]).toEqual(
      expect.arrayContaining(['dispelling', 'movement', 'randomness']),
    );
  });
});
