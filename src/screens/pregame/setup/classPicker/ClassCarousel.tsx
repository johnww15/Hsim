import { Switch } from '@fluentui/react-components';
import { useState } from 'react';
import { HEALER_CLASSES, type ClassProfile } from '@/content';
import { AbilityIcon } from '@/screens/shared/icons/AbilityIcon';
import { Carousel } from '@/screens/pregame/setup/Carousel';
import { ClassEmblem } from './ClassEmblem';

interface ClassCarouselProps {
  classId: string;
  onClass: (id: string) => void;
}

function ClassKit({ profile }: { profile: ClassProfile }) {
  return (
    <ul
      className="class-kit"
      aria-label="Abilities"
    >
      {profile.abilities.map((ability) => {
        const look = profile.looks[ability.id]!;
        return (
          <li key={ability.id}>
            <span className={`kit-icon tone-${look.tone}`}>
              <AbilityIcon icon={look.icon} />
            </span>
            {ability.name}
          </li>
        );
      })}
    </ul>
  );
}

const MAX_DIFFICULTY = 5;

/** A star for each level, filled up to the class's own. */
function ClassRating({ difficulty }: { difficulty: number }) {
  return (
    <p className="class-difficulty">
      Difficulty
      <span
        className="class-rating"
        role="img"
        aria-label={`${difficulty} of ${MAX_DIFFICULTY}`}
      >
        {Array.from({ length: MAX_DIFFICULTY }, (_, level) => (
          <svg
            key={level}
            className={level < difficulty ? 'rating-filled' : undefined}
            viewBox="0 0 24 24"
          >
            <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5-4.8-4.6 6.6-.9z" />
          </svg>
        ))}
      </span>
    </p>
  );
}

/** What makes the class easy or hard, in place of its abilities. */
function ClassDepth({ profile }: { profile: ClassProfile }) {
  return (
    <ul className="class-depth">
      {profile.advanced.points.map((point) => (
        <li key={point}>{point}</li>
      ))}
    </ul>
  );
}

interface ClassSlideProps {
  profile: ClassProfile;
  advanced: boolean;
  onAdvanced: (advanced: boolean) => void;
}

function ClassSlide({ profile, advanced, onAdvanced }: ClassSlideProps) {
  return (
    <article
      className={`class-slide tone-${profile.tone}`}
      aria-labelledby="class-name"
      aria-live="polite"
    >
      <div className="class-art">
        <ClassEmblem emblem={profile.emblem} />
      </div>
      <div className="class-about">
        <h2 id="class-name">{profile.name}</h2>
        <ul
          className="class-traits"
          aria-label="Traits"
        >
          {profile.traits.map((trait) => (
            <li key={trait}>{trait}</li>
          ))}
        </ul>
        <p>{profile.description}</p>
        <ClassRating difficulty={profile.advanced.difficulty} />
        <Switch
          label="Advanced description"
          checked={advanced}
          onChange={(_, data) => onAdvanced(data.checked)}
        />
        {advanced ? <ClassDepth profile={profile} /> : <ClassKit profile={profile} />}
      </div>
    </article>
  );
}

/** One class at a time. The one on show is the one that will be played. */
export function ClassCarousel({ classId, onClass }: ClassCarouselProps) {
  // Stays as it is from one class to the next, to compare them.
  const [advanced, setAdvanced] = useState(false);

  return (
    <Carousel
      noun="class"
      items={HEALER_CLASSES}
      chosenId={classId}
      onChoose={onClass}
    >
      {(at) => (
        <ClassSlide
          profile={HEALER_CLASSES[at]!}
          advanced={advanced}
          onAdvanced={setAdvanced}
        />
      )}
    </Carousel>
  );
}
