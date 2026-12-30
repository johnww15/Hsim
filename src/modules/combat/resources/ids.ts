/** Every resource there is. Each needs a definition of the same name. */
export const RESOURCE_IDS = ['mana', 'strain', 'health'] as const;

export type ResourceId = (typeof RESOURCE_IDS)[number];
