/** The parts of the setup panel, in order. */
export const TABS = [
  { value: 'class', name: 'Class' },
  { value: 'mechanics', name: 'Mechanics' },
  { value: 'keys', name: 'Key bindings' },
  { value: 'options', name: 'Options' },
] as const;

export type TabName = (typeof TABS)[number]['value'];
