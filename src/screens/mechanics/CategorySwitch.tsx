import { Checkbox } from '@fluentui/react-components';

interface CategorySwitchProps {
  title: string;
  ids: readonly string[];
  off: readonly string[];
  disabled: boolean;
  onSwitch: (id: string, on: boolean) => void;
}

/** Switches everything in a category at once, and shows a dash when only some of it is on. */
export function CategorySwitch({ title, ids, off, disabled, onSwitch }: CategorySwitchProps) {
  const on = ids.filter((id) => !off.includes(id)).length;
  return (
    <Checkbox
      aria-label={`All ${title.toLowerCase()}`}
      checked={disabled || on === 0 ? false : on === ids.length || 'mixed'}
      disabled={disabled}
      onChange={(_, data) => ids.forEach((id) => onSwitch(id, data.checked === true))}
    />
  );
}
