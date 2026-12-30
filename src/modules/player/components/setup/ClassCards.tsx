import { HEALER_CLASSES } from '../../../encounters';

interface ClassCardsProps {
  classId: string;
  onClass: (id: string) => void;
}

/** The classes side by side, scrolling sideways when they do not fit. */
export function ClassCards({ classId, onClass }: ClassCardsProps) {
  return (
    <ul className="class-cards">
      {HEALER_CLASSES.map((profile) => (
        <li key={profile.id}>
          <button
            type="button"
            className="class-card"
            aria-pressed={profile.id === classId}
            aria-label={profile.name}
            aria-describedby={`class-${profile.id}`}
            onClick={() => onClass(profile.id)}
          >
            <strong>{profile.name}</strong>
            <span id={`class-${profile.id}`}>{profile.description}</span>
            <span className="class-abilities">
              {profile.abilities.map((ability) => ability.name).join(' · ')}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
