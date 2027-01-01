import { bellkeeperFight, BELLKEEPER_NAME } from './bellkeeper';
import type { BossProfile } from './bossProfile';
import { hollowFight, HOLLOW_NAME } from './hollow';
import { firstFight, WARDEN_NAME } from './firstBoss';

export { BOSS_METERS, METER_MAX } from './bossMeters';
export type { BossEmblemName, BossProfile } from './bossProfile';

export const firstBoss: BossProfile = {
  id: 'firstBoss',
  name: WARDEN_NAME,
  description:
    'A straightforward fight to learn the ropes. Keep the tank standing, patch up the group and watch where you stand.',
  meters: { tank: 6, steady: 2, burst: 4, absorb: 0, dispelling: 2, movement: 2, randomness: 3 },
  emblem: 'horns',
  tone: 'red',
  encounter: firstFight,
};

const bellkeeper: BossProfile = {
  id: 'bellkeeper',
  name: BELLKEEPER_NAME,
  description: 'Long periods between heavy blows. Focus on preparing your group for each toll.',
  meters: { tank: 7, steady: 0, burst: 9, absorb: 0, dispelling: 3, movement: 2, randomness: 1 },
  emblem: 'bell',
  tone: 'gold',
  encounter: bellkeeperFight,
};

const hollow: BossProfile = {
  id: 'hollow',
  name: HOLLOW_NAME,
  description:
    'It swallows healing before it can reach your group. Clear each absorb before the next blow.',
  meters: { tank: 5, steady: 0, burst: 5, absorb: 9, dispelling: 0, movement: 2, randomness: 3 },
  emblem: 'maw',
  tone: 'violet',
  encounter: hollowFight,
};

/** In the order they are offered, the gentlest first. */
export const BOSSES: readonly BossProfile[] = [firstBoss, bellkeeper, hollow];
