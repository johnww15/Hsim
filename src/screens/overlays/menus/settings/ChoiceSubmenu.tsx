import {
  Menu,
  MenuItem,
  MenuItemRadio,
  MenuList,
  MenuPopover,
  MenuTrigger,
} from '@fluentui/react-components';

interface ChoiceSubmenuProps {
  label: string;
  value: string;
  options: { value: string; name: string }[];
  onChoose: (value: string) => void;
  disabled?: boolean;
}

/** A menu entry that shows the current choice and opens the others. */
export function ChoiceSubmenu({ label, value, options, onChoose, disabled }: ChoiceSubmenuProps) {
  return (
    <Menu
      checkedValues={{ choice: [value] }}
      onCheckedValueChange={(_, data) => onChoose(data.checkedItems[0]!)}
    >
      <MenuTrigger disableButtonEnhancement>
        <MenuItem disabled={disabled}>
          {label}: {options.find((option) => option.value === value)?.name}
        </MenuItem>
      </MenuTrigger>
      <MenuPopover>
        <MenuList>
          {options.map((option) => (
            <MenuItemRadio
              key={option.value}
              name="choice"
              value={option.value}
            >
              {option.name}
            </MenuItemRadio>
          ))}
        </MenuList>
      </MenuPopover>
    </Menu>
  );
}
