import { useCallback, useState } from 'react';
import { classById } from '../../content';
import { createMemoryBindingStore, type BindingStore } from '../../browser/controls';
import type { FightController } from '../controller/fightController';
import { useFight } from '../controller/useFight';
import { useFightKeys } from '../controller/useFightKeys';
import { AbilityBar } from '../actionBar/AbilityBar';
import { Bar } from '../shared/Bar';
import { Battlefield } from './Battlefield';
import { BossCastBar } from './BossCastBar';
import { CastBar } from './CastBar';
import { Countdown } from './Countdown';
import { useCountdown } from './useCountdown';
import type { DialogName } from '../menus/dialogName';
import { FightMenus } from '../menus/FightMenus';
import { OutcomePanel } from '../results/OutcomePanel';
import { Matchup } from '../setup/Matchup';
import { SetupPanel } from '../setup/SetupPanel';
import type { TabName } from '../setup/tabs';
import { tourSteps } from '../tutorial/steps';
import { Tour } from '../tutorial/Tour';
import { endReason } from './endReason';
import { FightControls } from './FightControls';
import { FightStatus } from './FightStatus';
import { ReplayTimeline } from '../replay/ReplayTimeline';
import { ResourceBars } from './ResourceBars';
import { SelfBuffs } from './SelfBuffs';
import { SkippedCasts } from './SkippedCasts';

interface FightScreenProps {
  controller: FightController;
  bindingStore?: BindingStore;
  /** How long each count before a fight lasts. Left out, a fight starts at once. */
  countMs?: number;
}

export function FightScreen(props: FightScreenProps) {
  const { controller, countMs = 0 } = props;
  const [bindingStore] = useState(() => props.bindingStore ?? createMemoryBindingStore());
  const snapshot = useFight(controller);
  const [targetId, setTargetId] = useState('');
  const [hoveredId, setHoveredId] = useState('');
  const [dialog, setDialog] = useState<DialogName | null>(null);
  const [tourAt, setTourAt] = useState(0);
  const [tab, setTab] = useState<TabName>('class');
  /** How often each slot has been used, so its button can flash each time. */
  const [presses, setPresses] = useState<Record<number, number>>({});
  const { encounter, status, units, now } = snapshot;

  const healer = units[encounter.healerId]!;
  const enemies = Object.values(units).filter((unit) => unit.team === 'enemy');
  const inProgress = status === 'running' || status === 'paused';
  const profile = classById(snapshot.classId)!;
  const countdown = useCountdown(
    countMs,
    useCallback(() => controller.start(), [controller]),
  );
  const { counting } = countdown;
  /** A new attempt, from a result or the pause menu, with the same count before it. */
  function playAgain() {
    controller.toSetup();
    countdown.begin();
  }

  // Keys go to the frame under the pointer first, without changing the target.
  const keyTargetId = hoveredId || targetId;
  function castFrom(abilityId: string | null, onTarget: string) {
    if (counting) {
      return;
    }
    // An empty slot, or an ability put there after this round began, does nothing.
    if (encounter.abilities.some((ability) => ability.id === abilityId)) {
      controller.cast(abilityId!, onTarget);
    }
  }
  /** By key or by click. The flash shows the press arrived, even if the cast is refused. */
  function pressSlot(slot: number, onTarget: string) {
    if (status === 'running' && snapshot.bar[slot]) {
      setPresses((counts) => ({ ...counts, [slot]: (counts[slot] ?? 0) + 1 }));
    }
    castFrom(snapshot.bar[slot] ?? null, onTarget);
  }
  const keys = useFightKeys({
    store: bindingStore,
    // Nothing can be done until the count is over.
    enabled: dialog === null && !counting,
    pausable: inProgress,
    onSlot: (slot) => pressSlot(slot, keyTargetId),
    onMove: (direction) => controller.move(direction),
    onTargetSelf: () => setTargetId(healer.id),
    onPause: () => controller.togglePause(),
  });
  function openDialog(name: DialogName | null) {
    // A fight does not carry on behind a dialog.
    if (name && status === 'running') {
      controller.togglePause();
    }
    setTourAt(0);
    setDialog(name);
  }
  const abilityName = (id: string) =>
    [...encounter.abilities, ...encounter.mechanics].find((entry) => entry.id === id)?.name ?? id;

  /** What the live battlefield and the preview in the setup have in common. */
  const battlefield = { snapshot, profile, abilityName };
  const ignore = () => {};
  const touring = dialog === 'tutorial';
  // During a fight there is no setup panel to go back to.
  const steps = touring
    ? tourSteps({
        moveKeys: keys.moveKeys,
        hasGrid: !encounter.noGrid,
        enrageMs: encounter.enrage?.afterMs,
      }).filter((step) => status === 'ready' || step.screen === 'fight')
    : [];
  const step = steps[tourAt];
  /** The tutorial lays out a fight to point at, without starting one. */
  const showFight = inProgress || counting || step?.screen === 'fight';
  const controls = (
    <FightControls
      asInFight={showFight}
      controller={controller}
      snapshot={snapshot}
      pauseKey={keys.pauseKey}
      counting={counting}
      onStart={countdown.begin}
    />
  );

  return (
    <div className="arena">
      {/* Before and after a fight, one panel takes the height of all three slots,
          so the action bar never moves. */}
      {showFight ? (
        <>
          <div className="stage-top">
            <div
              className="toolbar"
              data-tour="controls"
            >
              {controls}
            </div>
            <div
              className="fight"
              data-tour="boss"
            >
              {enemies.map((enemy) => (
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
              <FightStatus snapshot={snapshot} />
            </div>
          </div>
          <div className="stage-centre">
            <Battlefield
              {...battlefield}
              targetId={targetId}
              onSelect={setTargetId}
              onHover={setHoveredId}
            />
            {countdown.count !== null && <Countdown count={countdown.count} />}
          </div>
          <div className="stage-bottom">
            <div
              className="fight"
              data-tour="resources"
            >
              <CastBar
                snapshot={snapshot}
                healer={healer}
                abilityName={abilityName}
              >
                <SelfBuffs
                  healer={healer}
                  looks={profile.looks}
                  abilityName={abilityName}
                />
              </CastBar>
              <ResourceBars healer={healer} />
            </div>
          </div>
        </>
      ) : (
        <div className="stage-full">
          {status === 'ready' ? (
            <>
              <SetupPanel
                controller={controller}
                snapshot={snapshot}
                keys={keys}
                preview={
                  <Battlefield
                    {...battlefield}
                    targetId=""
                    onSelect={ignore}
                    onHover={ignore}
                  />
                }
                onTutorial={() => openDialog('tutorial')}
                // The tutorial opens the tab it is talking about.
                tab={step?.tab ?? tab}
                onTab={setTab}
              />
              <div
                className="toolbar"
                data-tour="controls"
              >
                <Matchup
                  snapshot={snapshot}
                  bosses={controller.bosses}
                  onTab={setTab}
                >
                  {controls}
                </Matchup>
              </div>
            </>
          ) : (
            <OutcomePanel
              won={status === 'completed'}
              reason={endReason(snapshot)}
              canReplay={snapshot.canReplay}
              onPlayAgain={playAgain}
              onWatchReplay={() => controller.watchReplay()}
              onResults={() => openDialog('results')}
              onChangeSetup={() => controller.toSetup()}
            />
          )}
        </div>
      )}

      <div
        className="action-bar"
        data-tour="action-bar"
      >
        {snapshot.replaying ? (
          <ReplayTimeline
            snapshot={snapshot}
            looks={profile.looks}
            onSpeed={(speed) => controller.setSpeed(speed)}
          />
        ) : (
          <AbilityBar
            bar={snapshot.bar}
            owner={profile}
            abilities={snapshot.abilities}
            looks={profile.looks}
            hotkey={keys.hotkey}
            caster={healer}
            groupSize={encounter.units.filter((unit) => unit.team === 'group').length}
            now={now}
            gcdMs={encounter.gcdMs}
            inProgress={inProgress || counting}
            presses={presses}
            onUse={(slot) => pressSlot(slot, targetId)}
            onAssign={(slot, abilityId) => controller.setSlot(slot, abilityId)}
          />
        )}
        {status === 'ready' && !counting && (
          <p className="bar-hint">Click a slot to change its ability.</p>
        )}
        <SkippedCasts
          skipped={snapshot.skipped}
          abilityName={abilityName}
        />
      </div>

      {step && (
        <Tour
          steps={steps}
          index={tourAt}
          onIndex={setTourAt}
          onClose={() => openDialog(null)}
        />
      )}

      <FightMenus
        controller={controller}
        snapshot={snapshot}
        keys={keys}
        dialog={dialog}
        onDialog={openDialog}
        onRestart={playAgain}
      />
    </div>
  );
}
