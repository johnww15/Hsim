import { Menu, MenuItem, MenuList, MenuPopover, MenuTrigger } from '@fluentui/react-components';
import type { ReactElement } from 'react';
import type { Ability } from '../../../abilities';

interface SlotPickerProps {
  abilities: Ability[];
  /** Off for the last ability on the bar, which cannot be removed. */
  canEmpty: boolean;
  onPick: (abilityId: string | null) => void;
  children: ReactElement;
}

/** Opens on a slot between rounds, to choose what sits there. */
export function SlotPicker({ abilities, canEmpty, onPick, children }: SlotPickerProps) {
  return (
    <Menu>
      <MenuTrigger disableButtonEnhancement>{children}</MenuTrigger>
      <MenuPopover>
        <MenuList>
          {abilities.map((ability) => (
            <MenuItem
              key={ability.id}
              onClick={() => onPick(ability.id)}
            >
              {ability.name}
            </MenuItem>
          ))}
          <MenuItem
            disabled={!canEmpty}
            onClick={() => onPick(null)}
          >
            Empty
          </MenuItem>
        </MenuList>
      </MenuPopover>
    </Menu>
  );
}
