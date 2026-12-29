import { baseHealer } from './baseHealer';
import { chronomender } from './chronomender';

export type { ClassProfile, HealShape, Look, Tone } from './classProfile';

/** The first is the one a fight is written for. */
export const HEALER_CLASSES = [baseHealer, chronomender];
