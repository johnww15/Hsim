interface BarProps {
  label: string;
  value: number;
  max: number;
  text?: string;
  kind: 'health' | 'mana' | 'cast' | 'enemy';
}

export function Bar({ label, value, max, text, kind }: BarProps) {
  const percent = max === 0 ? 0 : (value / max) * 100;

  return (
    <div
      className={`bar bar-${kind}`}
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.round(value)}
    >
      <div className="bar-fill" style={{ width: `${percent}%` }} />
      <span className="bar-text">{text ?? `${Math.round(value)} / ${max}`}</span>
    </div>
  );
}
