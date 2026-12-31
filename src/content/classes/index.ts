import { classic } from './classic/classic';
import { chronomender } from './chronomender/chronomender';
import { vitalist } from './vitalist/vitalist';
import { weaver } from './weaver/weaver';

export type { ClassProfile, EmblemName, IconName, Look } from './classProfile';

/** The class a fight is written for: it casts the encounter's own abilities. */
export const DEFAULT_CLASS = classic;

export const HEALER_CLASSES = [DEFAULT_CLASS, chronomender, vitalist, weaver];

export const classById = (id: string) => HEALER_CLASSES.find((profile) => profile.id === id);
