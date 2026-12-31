/** The parts of the setup panel, in order. */
export const TABS = [
  { value: 'class', name: 'Class' },
  { value: 'boss', name: 'Boss' },
  { value: 'keys', name: 'Key bindings' },
  { value: 'options', name: 'Options' },
] as const;

export type TabName = (typeof TABS)[number]['value'];
