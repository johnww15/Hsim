import { z } from 'zod';
import { abilitySchema, type Ability } from '../../../abilities';
import type { resourceSettingsSchema } from '../../../combat';

/** A picture of how a heal over time arrives. */
export type HealShape = 'falling' | 'rising' | 'level' | 'long';

/** A colour from the set the styles provide. */
export type Tone = 'amber' | 'rose' | 'cyan' | 'white' | 'violet';

/** How one ability's effect is told apart, wherever it is shown. */
export interface Look {
  tone: Tone;
  /** Left out for one that colour alone tells apart. */
  shape?: HealShape;
}

/** A frame has room for this many places beside a name. */
export const MAX_PLACES = 4;

/** What sets one healer apart from another. */
export interface ClassProfile {
  id: string;
  name: string;
  /** How it plays, for choosing between classes. */
  description: string;
  /** What the healer casts from, in place of the encounter's. */
  resources?: z.infer<typeof resourceSettingsSchema>;
  /** In the order they first take their places on the action bar. */
  abilities: Ability[];
  /** Added to what the tutorial says about a fight. */
  tips: string[];
  /**
   * Abilities whose effects keep a place on a party frame, in order from the
   * left. Other effects fill in after them.
   */
  places: string[];
  /** By ability id. Abilities left out are coloured by the kind of effect. */
  looks: Record<string, Look>;
}

export function defineClass(
  profile: Omit<ClassProfile, 'abilities'> & { abilities: z.input<typeof abilitySchema>[] },
): ClassProfile {
  if (profile.places.length > MAX_PLACES) {
    throw new Error(`${profile.name} has more than ${MAX_PLACES} frame places`);
  }
  const abilities = z.array(abilitySchema).parse(profile.abilities);
  for (const id of [...profile.places, ...Object.keys(profile.looks)]) {
    if (!abilities.some((ability) => ability.id === id)) {
      throw new Error(`${profile.name} has no ability "${id}"`);
    }
  }
  return { ...profile, abilities };
}
