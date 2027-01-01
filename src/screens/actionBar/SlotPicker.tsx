import {
  Menu,
  MenuItem,
  MenuList,
  MenuPopover,
  MenuTrigger,
  Tooltip,
} from '@fluentui/react-components';
import type { ReactElement } from 'react';
import type { Ability } from '../../rules/casting';
import type { ClassProfile } from '../../content';
import type { ActionBar } from '../../browser/saving/barStore';
import { AbilityIcon } from '../shared/icons/AbilityIcon';
import { AbilityHint } from './tooltip/AbilityTooltip';

interface SlotPickerProps {
  abilities: Ability[];
  looks: ClassProfile['looks'];
  /** What holds a slot already, to point out what does not. */
  bar: ActionBar;
  /** Off for the last ability on the bar, which cannot be removed. */
  canEmpty: boolean;
  onPick: (abilityId: string | null) => void;
  children: ReactElement;
}

/** Opens on a slot between rounds, to choose what sits there. */
export function SlotPicker({ abilities, looks, bar, canEmpty, onPick, children }: SlotPickerProps) {
  return (
    <Menu>
      <MenuTrigger disableButtonEnhancement>{children}</MenuTrigger>
      <MenuPopover>
        <MenuList hasIcons>
          {abilities.map((ability) => {
            const look = looks[ability.id];
            return (
              <Tooltip
                key={ability.id}
                content={{
                  className: 'ability-tooltip-box',
                  children: <AbilityHint ability={ability} />,
                }}
                relationship="description"
                // Beside the list, so the other names stay in view.
                positioning="after"
              >
                <MenuItem
                  // Shading shows it, so a screen reader has to be told.
                  {...(!bar.includes(ability.id) && {
                    className: 'picker-unplaced',
                    'aria-label': `${ability.name}, not on bar`,
                  })}
                  icon={
                    look && (
                      <span className={`picker-icon tone-${look.tone}`}>
                        <AbilityIcon icon={look.icon} />
                      </span>
                    )
                  }
                  onClick={() => onPick(ability.id)}
                >
                  {ability.name}
                </MenuItem>
              </Tooltip>
            );
          })}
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
