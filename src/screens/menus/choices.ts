import { GRID_SIZES, type GridSize } from '../../rules/units';
import { THEME_IDS, THEMES } from '../../browser/themes';
import type { GridChoice } from '../../browser/saving/gridStore';

export const SPEEDS = [0.5, 1, 1.5].map((speed) => ({ value: String(speed), name: `${speed}×` }));

export const GRIDS = [
  ...GRID_SIZES.map((size) => ({ value: String(size), name: `${size}×${size}` })),
  { value: 'off', name: 'Off' },
];

export const gridChoiceOf = (value: string): GridChoice =>
  value === 'off' ? value : (Number(value) as GridSize);

export const THEME_CHOICES = THEME_IDS.map((id) => ({ value: id, name: THEMES[id].name }));
