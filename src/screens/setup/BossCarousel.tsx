import { Field, Select } from '@fluentui/react-components';
import type { ReactNode } from 'react';
import type { GridChoice } from '../../browser/saving/gridStore';
import type { BossProfile } from '../../content';
import { silencedThreats } from '../../rules/fight';
import { gridChoiceOf, GRIDS } from '../menus/choices';
import { BossMeters } from './BossMeters';
import { Carousel } from './Carousel';
import { BossEmblem } from './ClassEmblem';

interface BossCarouselProps {
  bosses: readonly BossProfile[];
  bossId: string;
  onBoss: (id: string) => void;
  /** Mechanics switched off, by id. */
  off: readonly string[];
  grid: GridChoice;
  onGrid: (grid: GridChoice) => void;
  /** The chosen boss's attacks, each with its switch. */
  children: ReactNode;
}

export function BossCarousel({
  bosses,
  bossId,
  onBoss,
  off,
  grid,
  onGrid,
  children,
}: BossCarouselProps) {
  return (
    <Carousel
      noun="boss"
      items={bosses}
      chosenId={bossId}
      onChoose={onBoss}
    >
      {(at) => {
        const boss = bosses[at]!;
        return (
          <article
            className={`class-slide boss-slide tone-${boss.tone}`}
            aria-labelledby="boss-name"
          >
            {/* Across the top of every boss's card, and it stays as the card scrolls. */}
            <p className="boss-note">
              Each fight is designed around all of its attacks. Unticking some can help you learn
              it.
            </p>
            <div className="boss-side">
              <BossEmblem emblem={boss.emblem} />
              <BossMeters
                meters={boss.meters}
                silenced={silencedThreats(boss.encounter.mechanics, off, grid === 'off')}
              />
              {/* The same setting as in the options, beside what it changes. */}
              <Field
                className="boss-grid"
                label="Grid size"
                orientation="horizontal"
              >
                <Select
                  size="small"
                  value={String(grid)}
                  onChange={(_, data) => onGrid(gridChoiceOf(data.value))}
                >
                  {GRIDS.map((option) => (
                    <option
                      key={option.value}
                      value={option.value}
                    >
                      {option.name}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <div className="class-about">
              <h2 id="boss-name">{boss.name}</h2>
              <p>{boss.description}</p>
              {children}
            </div>
          </article>
        );
      }}
    </Carousel>
  );
}
