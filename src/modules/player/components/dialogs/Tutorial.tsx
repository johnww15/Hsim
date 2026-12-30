import {
  Button,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  DialogTrigger,
} from '@fluentui/react-components';
import type { ClassProfile, Encounter } from '../../../encounters';
import { AbilityTooltip } from '../actionBar/AbilityTooltip';

interface TutorialProps {
  encounter: Encounter;
  looks: ClassProfile['looks'];
  pauseKey: string;
  selfKey: string;
  moveKeys: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function Tutorial({
  encounter,
  looks,
  pauseKey,
  selfKey,
  moveKeys,
  open,
  onOpenChange,
}: TutorialProps) {
  const { abilities, gcdMs, queueWindowMs, enrage, guide, noGrid } = encounter;
  const tips = [...(guide?.tips ?? []), ...((!noGrid && guide?.gridTips) || [])];

  return (
    <Dialog
      open={open}
      onOpenChange={(_, data) => onOpenChange(data.open)}
    >
      <DialogSurface>
        <DialogBody>
          <DialogTitle>How to play</DialogTitle>
          <DialogContent>
            {guide && <p>{guide.briefing}</p>}

            <h3>Healing</h3>
            <ul>
              <li>Click a party frame to target it, then press the key of an action bar slot.</li>
              <li>Before a fight, click a slot to choose the ability in it.</li>
              {!noGrid && (
                <li>
                  {moveKeys} move you up, left, down and right on the grid. Moving stops a spell you
                  are still casting.
                </li>
              )}
              <li>A key pressed while pointing at a frame heals that one instead.</li>
              <li>The striped part of a health bar is a shield.</li>
              <li>{selfKey} targets yourself.</li>
              <li>{pauseKey} pauses and resumes. All keys can be changed under Settings.</li>
            </ul>

            <h3>Abilities</h3>
            <ol className="tutorial-abilities">
              {abilities.map((ability) => (
                <li key={ability.id}>
                  <AbilityTooltip
                    ability={ability}
                    look={looks[ability.id]}
                  />
                </li>
              ))}
            </ol>

            <h3>Ideas to play by</h3>
            <ul>
              {tips.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
              <li>
                Most abilities start a {gcdMs / 1000} s shared wait before the next one. A press in
                the last {queueWindowMs / 1000} s is remembered and cast for you.
              </li>
              {enrage && (
                <li>
                  After {enrage.afterMs / 1000} s enemies enrage and hit {enrage.damageMultiplier}{' '}
                  times as hard.
                </li>
              )}
            </ul>
          </DialogContent>
          <DialogActions>
            <DialogTrigger disableButtonEnhancement>
              <Button appearance="primary">Got it</Button>
            </DialogTrigger>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}
