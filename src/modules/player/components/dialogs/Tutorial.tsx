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
import type { Encounter } from '../../../encounters';
import { AbilityTooltip } from '../actionBar/AbilityTooltip';

interface TutorialProps {
  encounter: Encounter;
  pauseKey: string;
  selfKey: string;
  moveKeys: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function Tutorial({
  encounter,
  pauseKey,
  selfKey,
  moveKeys,
  open,
  onOpenChange,
}: TutorialProps) {
  const { abilities, gcdMs, queueWindowMs, enrage, guide } = encounter;

  return (
    <Dialog
      open={open}
      onOpenChange={(_, data) => onOpenChange(data.open)}
    >
      <DialogTrigger disableButtonEnhancement>
        <Button appearance="subtle">Show tutorial</Button>
      </DialogTrigger>
      <DialogSurface>
        <DialogBody>
          <DialogTitle>How to play</DialogTitle>
          <DialogContent>
            {guide && <p>{guide.briefing}</p>}

            <h3>Healing</h3>
            <ul>
              <li>Click a party frame to target it, then press the key of an action bar slot.</li>
              <li>Between rounds, click a slot to choose the ability in it.</li>
              <li>{moveKeys} move you up, left, down and right on the grid.</li>
              <li>A key pressed while pointing at a frame heals that one instead.</li>
              <li>The striped part of a health bar is a shield.</li>
              <li>{selfKey} targets yourself.</li>
              <li>{pauseKey} pauses and resumes. All keys can be changed under Key bindings.</li>
            </ul>

            <h3>Abilities</h3>
            <ol className="tutorial-abilities">
              {abilities.map((ability) => (
                <li key={ability.id}>
                  <AbilityTooltip ability={ability} />
                </li>
              ))}
            </ol>

            <h3>Ideas to play by</h3>
            <ul>
              {guide?.tips.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
              <li>
                Every ability starts a {gcdMs / 1000} s shared wait before the next one. A press in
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
