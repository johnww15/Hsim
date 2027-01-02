import { Field, Select } from '@fluentui/react-components';
import type { ReactNode } from 'react';
import { useThemeChoice, type BarThemeId, type ThemeId } from '@/browser/themes';
import type { GridChoice } from '@/browser/saving/gridStore';
import {
  gridChoiceOf,
  GRIDS,
  SPEEDS,
  THEME_CHOICES,
  BAR_THEME_CHOICES,
} from '@/screens/shared/choices';

interface OptionsFormProps {
  grid: GridChoice;
  onGrid: (choice: GridChoice) => void;
  speed: number;
  onSpeed: (speed: number) => void;
  preview: ReactNode;
}

interface ChoiceProps {
  /** For the tutorial to point at. */
  tour?: string;
  label: string;
  value: string;
  options: { value: string; name: string }[];
  onChoose: (value: string) => void;
}

function Choice({ tour, label, value, options, onChoose }: ChoiceProps) {
  return (
    <Field
      label={label}
      data-tour={tour}
    >
      <Select
        value={value}
        onChange={(_, data) => onChoose(data.value)}
      >
        {options.map((option) => (
          <option
            key={option.value}
            value={option.value}
          >
            {option.name}
          </option>
        ))}
      </Select>
    </Field>
  );
}

/** The settings that change the screen, beside a view of what they do to it. */
export function OptionsForm({ grid, onGrid, speed, onSpeed, preview }: OptionsFormProps) {
  const { themeId, choose, barThemeId, chooseBars } = useThemeChoice();

  return (
    <div className="options">
      <div className="option-fields">
        <Choice
          tour="grid-size"
          label="Grid size"
          value={String(grid)}
          options={GRIDS}
          onChoose={(value) => onGrid(gridChoiceOf(value))}
        />
        <Choice
          tour="game-speed"
          label="Game speed"
          value={String(speed)}
          options={SPEEDS}
          onChoose={(value) => onSpeed(Number(value))}
        />
        <Choice
          label="Colour theme"
          value={themeId}
          options={THEME_CHOICES}
          onChoose={(value) => choose(value as ThemeId)}
        />
        <Choice
          label="Bar theme"
          value={barThemeId}
          options={BAR_THEME_CHOICES}
          onChoose={(value) => chooseBars(value as BarThemeId)}
        />
      </div>
      {/* To look at only, so it takes no clicks or focus. */}
      <figure
        className="preview"
        aria-label="Preview of the fight"
        inert
      >
        {preview}
      </figure>
      <small className="version">Version {__APP_VERSION__}</small>
    </div>
  );
}
