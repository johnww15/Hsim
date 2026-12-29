import {
  Button,
  Menu,
  MenuItem,
  MenuItemRadio,
  MenuList,
  MenuPopover,
  MenuTrigger,
} from '@fluentui/react-components';
import type { DialogName } from './dialogName';

const SPEEDS = [0.5, 1, 1.5];

interface SettingsMenuProps {
  speed: number;
  onSpeed: (speed: number) => void;
  onOpen: (dialog: DialogName) => void;
}

/** Everything that sets up a fight, behind one button. */
export function SettingsMenu({ speed, onSpeed, onOpen }: SettingsMenuProps) {
  return (
    <Menu>
      <MenuTrigger disableButtonEnhancement>
        <Button>Settings</Button>
      </MenuTrigger>
      <MenuPopover>
        <MenuList>
          <MenuItem onClick={() => onOpen('mechanics')}>Mechanics</MenuItem>
          <MenuItem onClick={() => onOpen('keys')}>Key bindings</MenuItem>
          <Menu
            checkedValues={{ speed: [String(speed)] }}
            onCheckedValueChange={(_, data) => onSpeed(Number(data.checkedItems[0]))}
          >
            <MenuTrigger disableButtonEnhancement>
              <MenuItem>Game speed: {speed}×</MenuItem>
            </MenuTrigger>
            <MenuPopover>
              <MenuList>
                {SPEEDS.map((option) => (
                  <MenuItemRadio
                    key={option}
                    name="speed"
                    value={String(option)}
                  >
                    {option}×
                  </MenuItemRadio>
                ))}
              </MenuList>
            </MenuPopover>
          </Menu>
          <MenuItem onClick={() => onOpen('tutorial')}>Tutorial</MenuItem>
        </MenuList>
      </MenuPopover>
    </Menu>
  );
}
