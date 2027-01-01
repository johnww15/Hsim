import type { Encounter, MechanicThreat } from '@/rules/fight';

/** The large picture of a boss, drawn by the interface. */
export type BossEmblemName = 'horns' | 'bell' | 'maw';

/** A fight the player can choose, and how it is shown before it. */
export interface BossProfile {
  id: string;
  name: string;
  /** What the fight is like, for choosing between bosses. */
  description: string;
  /** How much of each the fight has, from 0 to METER_MAX. */
  meters: Record<MechanicThreat, number>;
  emblem: BossEmblemName;
  /** The colour of its emblem and its page. */
  tone: 'amber' | 'rose' | 'cyan' | 'violet' | 'green' | 'blue' | 'red' | 'gold';
  /** Its switchable mechanics need ids no other boss uses, as choices are saved by id. */
  encounter: Encounter;
}
