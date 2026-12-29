import {
  Button,
  Menu,
  MenuItem,
  MenuList,
  MenuPopover,
  MenuTrigger,
} from '@fluentui/react-components';
import { THEME_IDS, THEMES, useThemeChoice, type ThemeId } from '../../../themes';
import { ChoiceSubmenu } from './ChoiceSubmenu';
import type { DialogName } from './dialogName';

const SPEEDS = [0.5, 1, 1.5].map((speed) => ({ value: String(speed), name: `${speed}×` }));
const LOOKS = THEME_IDS.map((id) => ({ value: id, name: THEMES[id].name }));

interface SettingsMenuProps {
  speed: number;
  onSpeed: (speed: number) => void;
  onOpen: (dialog: DialogName) => void;
}

/** Everything that sets up a fight, behind one button. */
export function SettingsMenu({ speed, onSpeed, onOpen }: SettingsMenuProps) {
  const { themeId, choose } = useThemeChoice();

  return (
    <Menu>
      <MenuTrigger disableButtonEnhancement>
        <Button>Settings</Button>
      </MenuTrigger>
      <MenuPopover>
        <MenuList>
          <MenuItem onClick={() => onOpen('mechanics')}>Mechanics</MenuItem>
          <MenuItem onClick={() => onOpen('keys')}>Key bindings</MenuItem>
          <ChoiceSubmenu
            label="Game speed"
            value={String(speed)}
            options={SPEEDS}
            onChoose={(value) => onSpeed(Number(value))}
          />
          <ChoiceSubmenu
            label="Theme"
            value={themeId}
            options={LOOKS}
            onChoose={(value) => choose(value as ThemeId)}
          />
          <MenuItem onClick={() => onOpen('tutorial')}>Tutorial</MenuItem>
        </MenuList>
      </MenuPopover>
    </Menu>
  );
}
