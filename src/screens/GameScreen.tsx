import { useCallback, useState } from 'react';
import { classById } from '@/content';
import { createMemoryBindingStore, type BindingStore } from '@/browser/controls';
import type { FightController } from './controller/fightController';
import { useFight } from './controller/useFight';
import { useFightKeys } from './controller/useFightKeys';
import { AbilityBar } from './actionBar/AbilityBar';
import { Battlefield } from './fight/battlefield/Battlefield';
import { BossBars } from './fight/boss/BossBars';
import { CastBar } from './fight/healer/CastBar';
import { Countdown } from './fight/countdown/Countdown';
import { useCountdown } from './fight/countdown/useCountdown';
import { useEndHold } from './fight/useEndHold';
import { useMove } from './fight/battlefield/grid/useMove';
import type { DialogName } from './overlays/menus/dialogName';
import { FightMenus } from './overlays/menus/FightMenus';
import { menuState } from './overlays/menus/menuState';
import { OutcomePanel } from './postgame/outcome/OutcomePanel';
import { Matchup } from './pregame/setup/matchup/Matchup';
import { SetupPanel } from './pregame/setup/SetupPanel';
import type { TabName } from './pregame/setup/tabs';
import { tourSteps } from './overlays/tutorial/steps';
import { Tour } from './overlays/tutorial/Tour';
import { endReason } from './postgame/outcome/endReason';
import { FightControls } from './shared/FightControls';
import { useStableCallback } from './shared/useStableCallback';
import { FightStatus } from './fight/FightStatus';
import { ReplayTimeline } from './postgame/replay/ReplayTimeline';
import { ResourceBars } from './fight/healer/ResourceBars';
import { SelfBuffs } from './fight/healer/SelfBuffs';
import { SkippedCasts } from './postgame/replay/SkippedCasts';

interface GameScreenProps {
  controller: FightController;
  bindingStore?: BindingStore;
  /** How long each count before a fight lasts. Left out, a fight starts at once. */
  countMs?: number;
  /** How long a fight that has ended stays on screen before its result. */
  endHoldMs?: number;
}

export function GameScreen(props: GameScreenProps) {
  const { controller, countMs = 0, endHoldMs = 0 } = props;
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
  const inProgress = status === 'running' || status === 'paused';
  const profile = classById(snapshot.classId)!;
  const countdown = useCountdown(
    countMs,
    useCallback(() => controller.start(), [controller]),
  );
  const { counting } = countdown;
  /** The last moment of a fight, held still before its result. Nothing can be done in it. */
  const holding = useEndHold(status, endHoldMs);
  /** A new attempt, from a result or the pause menu, with the same count before it. */
  function playAgain() {
    controller.toSetup();
    countdown.begin();
  }

  const { move, bump } = useMove(controller, snapshot);

  // Keys go to the frame under the pointer first, without changing the target.
  const keyTargetId = hoveredId || targetId;
  function castFrom(abilityId: string | null, onTarget: string) {
    if (counting || holding) {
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
  const useSlot = useStableCallback((slot: number) => pressSlot(slot, targetId));
  const keys = useFightKeys({
    store: bindingStore,
    // Nothing can be done until the count is over.
    enabled: dialog === null && !counting && !holding,
    pausable: inProgress,
    onSlot: (slot) => pressSlot(slot, keyTargetId),
    onMove: move,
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
  const changeDialog = useStableCallback(openDialog);
  const restart = useStableCallback(playAgain);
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
  const showFight = inProgress || holding || counting || step?.screen === 'fight';
  const controls = (
    <FightControls
      asInFight={showFight}
      controller={controller}
      snapshot={snapshot}
      pauseKey={keys.pauseKey}
      counting={counting || holding}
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
              <BossBars snapshot={snapshot} />
              <FightStatus snapshot={snapshot} />
            </div>
          </div>
          <div className="stage-centre">
            <Battlefield
              {...battlefield}
              targetId={targetId}
              onSelect={setTargetId}
              onHover={setHoveredId}
              bump={bump}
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
              onFightLog={() => openDialog('fightLog')}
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
            inProgress={inProgress || holding || counting}
            presses={presses}
            onUse={useSlot}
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
        {...menuState(snapshot)}
        switchable={controller.switchable}
        actions={keys.actions}
        bindings={keys.bindings}
        onRebind={keys.rebind}
        onReset={keys.reset}
        dialog={dialog}
        onDialog={changeDialog}
        onRestart={restart}
      />
    </div>
  );
}
