import {
  Button,
  Menu,
  MenuItem,
  MenuList,
  MenuPopover,
  MenuTrigger,
} from '@fluentui/react-components';
import { HEALER_CLASSES } from '../../../encounters';
import { GRID_SIZES, type GridSize } from '../../../entities';
import type { GridChoice } from '../../storage/gridStore';
import { THEME_IDS, THEMES, useThemeChoice, type ThemeId } from '../../../themes';
import { ChoiceSubmenu } from './ChoiceSubmenu';
import type { DialogName } from './dialogName';

const SPEEDS = [0.5, 1, 1.5].map((speed) => ({ value: String(speed), name: `${speed}×` }));
const GRIDS = [
  ...GRID_SIZES.map((size) => ({ value: String(size), name: `${size}×${size}` })),
  { value: 'off', name: 'Off' },
];
const THEME_CHOICES = THEME_IDS.map((id) => ({ value: id, name: THEMES[id].name }));
const CLASSES = HEALER_CLASSES.map(({ id, name }) => ({ value: id, name }));

interface SettingsMenuProps {
  classId: string;
  onClass: (id: string) => void;
  speed: number;
  onSpeed: (speed: number) => void;
  grid: GridChoice;
  /** A fight under way keeps the class and grid it started with. */
  locked: boolean;
  onGrid: (choice: GridChoice) => void;
  onOpen: (dialog: DialogName) => void;
}

/** Everything that sets up a fight, behind one button. */
export function SettingsMenu(props: SettingsMenuProps) {
  const { classId, onClass, speed, onSpeed, grid, locked, onGrid, onOpen } = props;
  const { themeId, choose } = useThemeChoice();

  return (
    <Menu>
      <MenuTrigger disableButtonEnhancement>
        <Button>Settings</Button>
      </MenuTrigger>
      <MenuPopover>
        <MenuList>
          <ChoiceSubmenu
            label="Class"
            value={classId}
            options={CLASSES}
            disabled={locked}
            onChoose={onClass}
          />
          <MenuItem onClick={() => onOpen('mechanics')}>Mechanics</MenuItem>
          <MenuItem onClick={() => onOpen('keys')}>Key bindings</MenuItem>
          <ChoiceSubmenu
            label="Grid size"
            value={String(grid)}
            options={GRIDS}
            disabled={locked}
            onChoose={(value) => onGrid(value === 'off' ? value : (Number(value) as GridSize))}
          />
          <ChoiceSubmenu
            label="Game speed"
            value={String(speed)}
            options={SPEEDS}
            onChoose={(value) => onSpeed(Number(value))}
          />
          <ChoiceSubmenu
            label="Theme"
            value={themeId}
            options={THEME_CHOICES}
            onChoose={(value) => choose(value as ThemeId)}
          />
          <MenuItem onClick={() => onOpen('tutorial')}>Tutorial</MenuItem>
        </MenuList>
      </MenuPopover>
    </Menu>
  );
}
