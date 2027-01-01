import { GRID_SIZES, type GridSize } from '../../rules/units';
import { BAR_THEME_IDS, BAR_THEME_NAMES, THEME_IDS, THEMES } from '../../browser/themes';
import type { GridChoice } from '../../browser/saving/gridStore';

export const SPEEDS = [0.5, 1, 1.5].map((speed) => ({ value: String(speed), name: `${speed}×` }));

export const GRIDS = [
  ...GRID_SIZES.map((size) => ({ value: String(size), name: `${size}×${size}` })),
  { value: 'off', name: 'Off' },
];

export const gridChoiceOf = (value: string): GridChoice =>
  value === 'off' ? value : (Number(value) as GridSize);

export const THEME_CHOICES = THEME_IDS.map((id) => ({ value: id, name: THEMES[id].name }));

export const BAR_THEME_CHOICES = BAR_THEME_IDS.map((id) => ({
  value: id,
  name: BAR_THEME_NAMES[id],
}));
