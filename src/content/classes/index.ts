import { classic } from './classic/classic';
import { chronomender } from './chronomender/chronomender';
import { vitalist } from './vitalist/vitalist';
import { weaver } from './weaver/weaver';

export type { ClassProfile, EmblemName, IconName, Look } from './classProfile';

/** The class a fight is written for: it casts the encounter's own abilities. */
export const DEFAULT_CLASS = classic;

/** From the easiest to the hardest, the order they are offered in. */
export const HEALER_CLASSES = [DEFAULT_CLASS, weaver, chronomender, vitalist];

export const classById = (id: string) => HEALER_CLASSES.find((profile) => profile.id === id);
