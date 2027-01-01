import type { ReactNode } from 'react';
import { classById, type BossProfile } from '@/content';
import { BossEmblem, ClassEmblem } from '@/screens/pregame/setup/classPicker/ClassEmblem';
import type { TabName } from '@/screens/pregame/setup/tabs';
import type { FightSnapshot } from '@/screens/controller/fightController';
import { useChangeMark } from '@/screens/shared/changeMark/useChangeMark';

interface SideProps {
  kind: string;
  name: string;
  tone: string;
  onOpen: () => void;
  children: ReactNode;
}

/** One side of the fight to come. Pressing it goes to where it is chosen. */
function Side({ kind, name, tone, onOpen, children }: SideProps) {
  const changed = useChangeMark(name);
  return (
    <button
      type="button"
      className={`matchup-side tone-${tone}`}
      aria-label={`${kind}: ${name}`}
      data-changed={changed}
      onClick={onOpen}
    >
      {children}
      {/* Without "The", which they all share. The spoken name keeps it. */}
      <span className="matchup-name">{name.replace(/^The /, '')}</span>
    </button>
  );
}

interface MatchupProps {
  snapshot: FightSnapshot;
  bosses: readonly BossProfile[];
  onTab: (tab: TabName) => void;
  /** The Start button, between the two. */
  children: ReactNode;
}

interface SettingProps {
  /** Which setting it is, as each has its own width. */
  kind: 'grid' | 'speed';
  text: string;
  /** Spoken in place of the text, where the icon carries part of the meaning. */
  label?: string;
  /** Turned off, which dashes its outline. */
  off?: boolean;
  onOpen: () => void;
  /** The lines of its icon. */
  children: ReactNode;
}

/** How the fight is set to run. Pressing it goes to where that is changed. */
function Setting({ kind, text, label, off, onOpen, children }: SettingProps) {
  const changed = useChangeMark(text);
  return (
    <button
      type="button"
      className={`matchup-setting matchup-setting-${kind}${off ? ' matchup-setting-off' : ''}`}
      data-changed={changed}
      aria-label={label}
      onClick={onOpen}
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        {children}
      </svg>
      {text}
    </button>
  );
}

/** Who is about to fight whom, either side of the button that starts it. */
export function Matchup({ snapshot, bosses, onTab, children }: MatchupProps) {
  const profile = classById(snapshot.classId)!;
  const boss = bosses.find((entry) => entry.id === snapshot.bossId)!;
  const groupSize = snapshot.encounter.units.filter((unit) => unit.team === 'group').length;
  const grid = snapshot.grid !== 'off';
  const gridSize = grid ? `${snapshot.grid}×${snapshot.grid}` : 'Off';
  const { speed } = snapshot;
  return (
    <div className="matchup">
      <div className="matchup-group">
        {/* Not a button: there is nowhere to change it. */}
        <span className="matchup-setting matchup-setting-group matchup-fixed">
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="M12 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM6 20a6 6 0 0 1 12 0M5 8a2 2 0 1 0 0 4M19 8a2 2 0 1 1 0 4M2 19a4 4 0 0 1 3-4M22 19a4 4 0 0 0-3-4" />
          </svg>
          Group of {groupSize}
        </span>
        <Side
          kind="Class"
          name={profile.name}
          tone={profile.tone}
          onOpen={() => onTab('class')}
        >
          <ClassEmblem emblem={profile.emblem} />
        </Side>
      </div>
      {children}
      <div className="matchup-fight">
        <Side
          kind="Boss"
          name={boss.name}
          tone={boss.tone}
          onOpen={() => onTab('boss')}
        >
          <BossEmblem emblem={boss.emblem} />
        </Side>
        <Setting
          kind="grid"
          text={gridSize}
          label={`Grid: ${gridSize}`}
          off={!grid}
          onOpen={() => onTab('options')}
        >
          <path d="M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18" />
          {!grid && <path d="M2 22L22 2" />}
        </Setting>
        <Setting
          kind="speed"
          text={`${speed}× speed`}
          onOpen={() => onTab('options')}
        >
          <path d="M3 5l9 7-9 7zM13 5l9 7-9 7z" />
        </Setting>
      </div>
    </div>
  );
}
