import type { Refusal } from '../../../rules/fight';

interface SkippedCastsProps {
  skipped: Refusal[];
  abilityName: (abilityId: string) => string;
}

export function SkippedCasts({ skipped, abilityName }: SkippedCastsProps) {
  if (skipped.length === 0) {
    return null;
  }

  return (
    <ul
      className="skipped"
      aria-label="Skipped casts"
    >
      {skipped.map((cast, index) => (
        <li key={index}>
          {(cast.time / 1000).toFixed(1)}s {abilityName(cast.abilityId)} skipped
        </li>
      ))}
    </ul>
  );
}
