import { z } from 'zod';
import { abilitySchema, type Ability } from '../../rules/casting';
import type { resourceSettingsSchema } from '../../rules/combat';

/** A picture that tells one ability from another, drawn by the interface. */
export type IconName =
  | 'falling'
  | 'rising'
  | 'level'
  | 'long'
  | 'cross'
  | 'bolt'
  | 'spark'
  | 'group'
  | 'shield'
  | 'leaf'
  | 'drop'
  | 'sun'
  | 'hourglass'
  | 'ripple'
  | 'chevrons'
  | 'sword'
  | 'link'
  | 'heart'
  | 'surge'
  | 'equals'
  | 'renew'
  | 'bounce';

/** A colour from the set the styles provide. */
export type Tone =
  'amber' | 'rose' | 'cyan' | 'white' | 'violet' | 'green' | 'blue' | 'red' | 'gold';

/** The large picture of a class, drawn by the interface. */
export type EmblemName = 'chalice' | 'timeglass' | 'heart' | 'loom';

/** How one ability is told apart, on its button and as an effect on a frame. */
export interface Look {
  tone: Tone;
  icon: IconName;
}

/** A frame has room for this many places beside a name. */
export const MAX_PLACES = 4;

/** What sets one healer apart from another. */
export interface ClassProfile {
  id: string;
  name: string;
  /** How it plays, for choosing between classes. */
  description: string;
  /*
   * The text on a class page is about ideas and how the class feels to play. It
   * names no abilities, as they may be added or redone. Each advanced point fits
   * on one line, without colons, dashes or other punctuation it can do without.
   */
  /** Its mechanics and style of play, a few words each. */
  traits: string[];
  /** For a player who wants to know what they are taking on. */
  advanced: {
    /** Out of 5. */
    difficulty: 1 | 2 | 3 | 4 | 5;
    /** What makes it easy or hard to play. */
    points: string[];
  };
  emblem: EmblemName;
  /** The colour of its emblem and its page. */
  tone: Tone;
  /** What the healer casts from, in place of the encounter's. */
  resources?: z.infer<typeof resourceSettingsSchema>;
  /** In the order they first take their places on the action bar. */
  abilities: Ability[];
  /**
   * Abilities whose effects keep a place on a group frame, in order from the
   * left. Other effects fill in after them.
   */
  places: string[];
  /** By ability id, one for each ability. */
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
  const plain = abilities.find((ability) => !profile.looks[ability.id]);
  if (plain) {
    throw new Error(`${profile.name} has no look for "${plain.id}"`);
  }
  return { ...profile, abilities };
}
