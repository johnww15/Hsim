import { Select } from '@fluentui/react-components';
import type { GridChoice } from '../../../../browser/saving/gridStore';
import { gridChoiceOf, GRIDS } from '../../../shared/choices';

interface GridPickerProps {
  grid: GridChoice;
  onGrid: (grid: GridChoice) => void;
}

/** The same setting as in the options, small, beside what it changes. */
export function GridPicker({ grid, onGrid }: GridPickerProps) {
  return (
    <Select
      className="grid-picker"
      size="small"
      aria-label="Grid size"
      value={String(grid)}
      onChange={(_, data) => onGrid(gridChoiceOf(data.value))}
    >
      {GRIDS.map((option) => (
        <option
          key={option.value}
          value={option.value}
        >
          {option.name}
        </option>
      ))}
    </Select>
  );
}
