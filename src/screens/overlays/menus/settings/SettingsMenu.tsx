import {
  Button,
  Menu,
  MenuItem,
  MenuList,
  MenuPopover,
  MenuTrigger,
} from '@fluentui/react-components';
import { HEALER_CLASSES } from '../../../../content';
import type { GridChoice } from '../../../../browser/saving/gridStore';
import { useThemeChoice, type BarThemeId, type ThemeId } from '../../../../browser/themes';
import {
  gridChoiceOf,
  GRIDS,
  SPEEDS,
  THEME_CHOICES,
  BAR_THEME_CHOICES,
} from '../../../shared/choices';
import { ChoiceSubmenu } from './ChoiceSubmenu';
import type { DialogName } from '../dialogName';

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

/** The settings, behind one button, for a paused fight. */
export function SettingsMenu(props: SettingsMenuProps) {
  const { classId, onClass, speed, onSpeed, grid, locked, onGrid, onOpen } = props;
  const { themeId, choose, barThemeId, chooseBars } = useThemeChoice();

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
          <MenuItem onClick={() => onOpen('boss')}>Boss</MenuItem>
          <MenuItem onClick={() => onOpen('keys')}>Key bindings</MenuItem>
          <ChoiceSubmenu
            label="Grid size"
            value={String(grid)}
            options={GRIDS}
            disabled={locked}
            onChoose={(value) => onGrid(gridChoiceOf(value))}
          />
          <ChoiceSubmenu
            label="Game speed"
            value={String(speed)}
            options={SPEEDS}
            onChoose={(value) => onSpeed(Number(value))}
          />
          <ChoiceSubmenu
            label="Colour theme"
            value={themeId}
            options={THEME_CHOICES}
            onChoose={(value) => choose(value as ThemeId)}
          />
          <ChoiceSubmenu
            label="Bar theme"
            value={barThemeId}
            options={BAR_THEME_CHOICES}
            onChoose={(value) => chooseBars(value as BarThemeId)}
          />
          <MenuItem onClick={() => onOpen('tutorial')}>Tutorial</MenuItem>
        </MenuList>
      </MenuPopover>
    </Menu>
  );
}
