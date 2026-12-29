import { baseHealer } from './baseHealer';
import { chronomender } from './chronomender';

export type { ClassProfile, HealShape, Look } from './classProfile';

/** The class a fight is written for: it casts the encounter's own abilities. */
export const DEFAULT_CLASS = baseHealer;

export const HEALER_CLASSES = [DEFAULT_CLASS, chronomender];

export const classById = (id: string) => HEALER_CLASSES.find((profile) => profile.id === id);
