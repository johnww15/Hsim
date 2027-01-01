import type { FightSnapshot } from '@/screens/controller/fightController';
import { Bar } from '@/screens/shared/bars/Bar';
import { BossCastBar } from './BossCastBar';

/** The boss's health and cast bars, tinted red once it has enraged. */
export function BossBars({ snapshot }: { snapshot: FightSnapshot }) {
  const { encounter, units, now, enraged } = snapshot;

  return (
    <div className={enraged ? 'boss-bars boss-bars-enraged' : 'boss-bars'}>
      {Object.values(units)
        .filter((unit) => unit.team === 'enemy')
        .map((enemy) => (
          <div key={enemy.id}>
            <span>{enemy.name}</span>
            <Bar
              label={`${enemy.name} health`}
              value={enemy.health}
              max={enemy.maxHealth}
              kind="enemy"
            />
          </div>
        ))}
      <BossCastBar
        encounter={encounter}
        now={now}
      />
    </div>
  );
}
