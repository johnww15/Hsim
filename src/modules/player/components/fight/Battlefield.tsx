import type { ClassProfile } from '../../../encounters';
import type { FightSnapshot } from '../../controller/fightController';
import { DodgeGrid } from '../encounter/DodgeGrid';
import { Timeline } from '../encounter/Timeline';
import { PartyFrame } from '../party/PartyFrame';

interface BattlefieldProps {
  snapshot: FightSnapshot;
  profile: ClassProfile;
  abilityName: (id: string) => string;
  targetId: string;
  onSelect: (unitId: string) => void;
  onHover: (unitId: string) => void;
}

/** The party, the grid unless it is off, and what is coming. */
export function Battlefield(props: BattlefieldProps) {
  const { snapshot, profile, abilityName, targetId, onSelect, onHover } = props;
  const { encounter, units, now } = snapshot;
  const party = Object.values(units).filter((unit) => unit.team === 'party');

  return (
    <div className="battlefield">
      <div
        className="party"
        data-tour="party"
      >
        {party.map((unit) => (
          <PartyFrame
            key={unit.id}
            unit={unit}
            now={now}
            abilityName={abilityName}
            profile={profile}
            selected={unit.id === targetId}
            onSelect={onSelect}
            onHover={onHover}
          />
        ))}
      </div>
      {!encounter.noGrid && (
        <DodgeGrid
          size={encounter.gridSize}
          position={units[encounter.healerId]!.position}
          pools={snapshot.pools}
          now={now}
        />
      )}
      <Timeline
        encounter={encounter}
        now={now}
      />
    </div>
  );
}
