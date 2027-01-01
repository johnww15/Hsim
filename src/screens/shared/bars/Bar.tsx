import type { ResourceId } from '@/rules/combat';
import type { ReactNode } from 'react';

interface BarProps {
  label: string;
  value: number;
  max: number;
  text?: ReactNode;
  /** Damage a shield can still take, drawn on the same scale as the value. */
  shield?: number;
  /** Healing still to be swallowed, drawn over the end of the health. */
  healAbsorb?: number;
  kind: 'health' | 'cast' | 'enemy' | ResourceId;
}

export function Bar({ label, value, max, text, shield = 0, healAbsorb = 0, kind }: BarProps) {
  const toPercent = (amount: number) => (max === 0 ? 0 : (amount / max) * 100);
  const percent = toPercent(value);
  const shieldPercent = Math.min(toPercent(shield), 100);

  const absorbPercent = Math.min(toPercent(healAbsorb), 100);
  const marks = [shield > 0 && 'shielded', healAbsorb > 0 && 'healing absorbed'].filter(Boolean);

  return (
    <div
      className={`bar bar-${kind}`}
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.round(value)}
      aria-valuetext={marks.length > 0 ? [Math.round(value), ...marks].join(', ') : undefined}
    >
      <div
        className="bar-fill"
        style={{ width: `${percent}%` }}
      />
      {healAbsorb > 0 && (
        <div
          className="bar-heal-absorb"
          style={{
            left: `${Math.max(percent - absorbPercent, 0)}%`,
            width: `${absorbPercent}%`,
          }}
        />
      )}
      {shield > 0 && (
        // Follows on from the health, and overlaps it when there is no room left.
        <div
          className="bar-shield"
          style={{ left: `${Math.min(percent, 100 - shieldPercent)}%`, width: `${shieldPercent}%` }}
        />
      )}
      <span className="bar-text">{text ?? `${Math.round(value)} / ${max}`}</span>
    </div>
  );
}
