import { baseHealer } from './baseHealer';
import { chronomender } from './chronomender';
import { vitalist } from './vitalist';

export type { ClassProfile, EmblemName, IconName, Look } from './classProfile';

/** The class a fight is written for: it casts the encounter's own abilities. */
export const DEFAULT_CLASS = baseHealer;

export const HEALER_CLASSES = [DEFAULT_CLASS, chronomender, vitalist];

export const classById = (id: string) => HEALER_CLASSES.find((profile) => profile.id === id);
