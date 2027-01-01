import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
} from '@fluentui/react-components';
import { useState, type ReactNode } from 'react';
import { categoryOf, MECHANIC_CATEGORIES, type Encounter } from '../../../rules/fight';
import { CategorySwitch } from './CategorySwitch';
import { MechanicRow, type MechanicRowProps } from './MechanicRow';

export interface MechanicListProps extends Omit<MechanicRowProps, 'entry'> {
  mechanics: Encounter['mechanics'];
  /** What needs the grid cannot happen without it. */
  noGrid: boolean;
  /** Shown beside the heading of the grid's own category. */
  gridPicker?: ReactNode;
}

/** The switches, under a heading for each category that can be folded away. */
export function MechanicList({ mechanics, noGrid, gridPicker, ...row }: MechanicListProps) {
  // Those folded away by hand, so that a category not seen before starts open.
  const [folded, setFolded] = useState<readonly string[]>([]);
  const groups = MECHANIC_CATEGORIES.map((category) => ({
    ...category,
    unavailable: noGrid && category.needsGrid,
    entries: mechanics.filter((entry) => categoryOf(entry).id === category.id),
  })).filter((group) => group.entries.length > 0);
  const open = groups
    .filter((group) => !group.unavailable && !folded.includes(group.id))
    .map((group) => group.id);

  return (
    <>
      {row.locked && <p>To change these, quit to setup.</p>}
      <Accordion
        className="switch-groups"
        data-tour="attacks"
        multiple
        collapsible
        openItems={open}
        onToggle={(_, data) => {
          const id = data.value as string;
          setFolded((ids) =>
            ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id],
          );
        }}
      >
        {groups.map(({ id, title, unavailable, entries }) => (
          <AccordionItem
            key={id}
            className="switch-group"
            value={id}
            disabled={unavailable}
          >
            <div className="switch-heading">
              <CategorySwitch
                title={title}
                ids={entries.map((entry) => entry.id)}
                off={row.off}
                disabled={unavailable || row.locked}
                onSwitch={row.onSwitch}
              />
              <AccordionHeader
                as="h3"
                size="small"
              >
                {title}
              </AccordionHeader>
              {id === 'grid' && gridPicker}
              {/* After the picker, which is what would change it. */}
              {unavailable && <span className="switch-note">(grid disabled)</span>}
            </div>
            <AccordionPanel>
              <ul
                className="switches"
                aria-label={title}
              >
                {entries.map((entry) => (
                  <MechanicRow
                    key={entry.id}
                    entry={entry}
                    {...row}
                  />
                ))}
              </ul>
            </AccordionPanel>
          </AccordionItem>
        ))}
      </Accordion>
    </>
  );
}
