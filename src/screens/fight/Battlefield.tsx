import type { ClassProfile } from '../../content';
import type { FightSnapshot } from '../controller/fightController';
import { DodgeGrid } from '../grid/DodgeGrid';
import type { Bump } from '../grid/useMarkerMotion';
import { Timeline } from '../attackTimeline/Timeline';
import { GroupFrame } from '../group/GroupFrame';

interface BattlefieldProps {
  snapshot: FightSnapshot;
  profile: ClassProfile;
  abilityName: (id: string) => string;
  targetId: string;
  onSelect: (unitId: string) => void;
  onHover: (unitId: string) => void;
  /** The latest push against the edge of the grid. */
  bump?: Bump | null;
}

/** The group, the grid unless it is off, and what is coming. */
export function Battlefield(props: BattlefieldProps) {
  const { snapshot, profile, abilityName, targetId, onSelect, onHover, bump } = props;
  const { encounter, units, now } = snapshot;
  const group = Object.values(units).filter((unit) => unit.team === 'group');

  return (
    <div className="battlefield">
      <div
        className="group"
        data-tour="group"
      >
        {group.map((unit) => (
          <GroupFrame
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
          landings={snapshot.landings}
          bump={bump}
        />
      )}
      <Timeline
        encounter={encounter}
        now={now}
      />
    </div>
  );
}
