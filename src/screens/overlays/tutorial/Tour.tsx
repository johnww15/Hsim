import { Button, useModalAttributes } from '@fluentui/react-components';
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { currentFit } from '../../../browser/fitWindow';
import { litRound, placeCard, type Box, type Placement } from './placeCard';
import type { TourStep } from './steps';

interface TourProps {
  steps: TourStep[];
  index: number;
  onIndex: (index: number) => void;
  onClose: () => void;
}

/** A card that points at one part of the screen at a time, with the rest dimmed. */
export function Tour({ steps, index, onIndex, onClose }: TourProps) {
  const step = steps[index]!;
  const last = index === steps.length - 1;
  const card = useRef<HTMLDivElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const [view, setView] = useState<{ lit: Box | null; place: Placement }>();
  const { modalAttributes } = useModalAttributes({ trapFocus: true });

  // Once for each step, so the player can still scroll away from the target.
  useLayoutEffect(() => {
    if (step.target) {
      document.querySelector(step.target)?.scrollIntoView?.({ block: 'nearest' });
    }
  }, [step.target, index]);

  useLayoutEffect(() => {
    function measure() {
      const target = step.target ? document.querySelector(step.target) : null;
      // The card and its light are drawn inside the game, so they work in its scaled units.
      const fit = currentFit();
      const screen = { width: window.innerWidth / fit, height: window.innerHeight / fit };
      const rect = target?.getBoundingClientRect();
      const lit = rect
        ? litRound(
            new DOMRect(rect.x / fit, rect.y / fit, rect.width / fit, rect.height / fit),
            screen,
          )
        : null;
      const size = { width: card.current!.offsetWidth, height: card.current!.offsetHeight };
      setView({ lit, place: placeCard(lit, size, screen) });
    }
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [step]);

  useEffect(() => next.current?.focus(), [index]);

  const go = (by: number) => onIndex(Math.max(index + by, 0));
  /** Going on from the last step ends the tour. */
  const forward = () => (last ? onClose() : go(1));
  function onKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      onClose();
    } else if (event.key === 'ArrowRight') {
      forward();
    } else if (event.key === 'ArrowLeft') {
      go(-1);
    }
  }
  const place = view?.place;

  return (
    <div
      className={view?.lit ? 'tour' : 'tour tour-dim'}
      // A click on the dimmed part would take the keys away from the card.
      onMouseDown={(event) => event.preventDefault()}
    >
      {view?.lit && (
        <div
          className="tour-light"
          style={view.lit}
        />
      )}
      <div
        {...modalAttributes}
        ref={card}
        className="tour-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
        aria-describedby="tour-text"
        style={{ left: place?.left, top: place?.top }}
        onKeyDown={onKeyDown}
      >
        {place?.side && (
          <span
            className={`tour-pointer tour-pointer-${place.side}`}
            style={{ '--along': `${place.along}px` } as React.CSSProperties}
          />
        )}
        <header>
          <span>
            {index + 1} of {steps.length}
          </span>
          <h2 id="tour-title">{step.title}</h2>
        </header>
        <ul id="tour-text">
          {step.points.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
        <div className="tour-actions">
          <Button
            appearance="transparent"
            size="small"
            className="tour-quiet tour-skip"
            onClick={onClose}
          >
            Skip
          </Button>
          <Button
            appearance="transparent"
            size="small"
            className="tour-quiet"
            disabled={index === 0}
            onClick={() => go(-1)}
          >
            Back
          </Button>
          <Button
            ref={next}
            appearance="primary"
            size="small"
            onClick={forward}
          >
            {last ? 'Done' : 'Next'}
          </Button>
        </div>
      </div>
    </div>
  );
}
