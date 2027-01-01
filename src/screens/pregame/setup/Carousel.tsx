import { Button } from '@fluentui/react-components';
import type { ReactNode } from 'react';

interface CarouselProps {
  /** What is being chosen, for the arrows, such as "class". */
  noun: string;
  items: readonly { id: string; name: string }[];
  chosenId: string;
  onChoose: (id: string) => void;
  /** The page of the chosen item. */
  children: (at: number) => ReactNode;
}

/** One page at a time. The one on show is the one that will be played. */
export function Carousel({ noun, items, chosenId, onChoose, children }: CarouselProps) {
  const at = Math.max(
    0,
    items.findIndex((item) => item.id === chosenId),
  );
  const count = items.length;
  /** Round from either end to the other. */
  const step = (by: number) => onChoose(items[(at + by + count) % count]!.id);
  // With one to choose from, there is nowhere to go.
  const several = count > 1;
  const arrow = (by: number, label: string, sign: string) =>
    several && (
      <Button
        appearance="subtle"
        aria-label={`${label} ${noun}`}
        onClick={() => step(by)}
      >
        {sign}
      </Button>
    );

  return (
    <div className="class-carousel">
      <div className="class-stage">
        {arrow(-1, 'Previous', '‹')}
        {children(at)}
        {arrow(1, 'Next', '›')}
      </div>
      {several && (
        <div
          className="class-dots"
          data-tour={`${noun}-dots`}
        >
          {items.map((item, i) => (
            <button
              key={item.id}
              type="button"
              aria-label={item.name}
              aria-pressed={i === at}
              onClick={() => onChoose(item.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
