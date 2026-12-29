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
import { useEffect, useState } from 'react';
import {
  canBind,
  chordLabel,
  chordOf,
  conflictingActions,
  type Bindings,
  type Chord,
} from '../../../input';

interface KeyBindingsProps {
  actions: { id: string; name: string }[];
  bindings: Bindings;
  onRebind: (actionId: string, chord: Chord) => void;
  onReset: () => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function KeyBindings(props: KeyBindingsProps) {
  const { actions, bindings, onRebind, onReset, open, onOpenChange } = props;
  /** The action waiting for its new key. */
  const [listening, setListening] = useState('');
  const conflicts = conflictingActions(bindings);

  useEffect(() => {
    if (!listening) {
      return;
    }
    function onKeyDown(event: KeyboardEvent) {
      // Tab still moves on, so the keyboard is never trapped here.
      if (event.code === 'Tab') {
        return setListening('');
      }
      // Kept from the dialog, so Escape cancels the change and leaves it open.
      event.preventDefault();
      event.stopPropagation();
      if (event.code === 'Escape') {
        return setListening('');
      }
      const chord = chordOf(event);
      if (!chord || !canBind(chord)) {
        return;
      }
      onRebind(listening, chord);
      setListening('');
    }
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [listening, onRebind]);

  return (
    <Dialog
      open={open}
      onOpenChange={(_, data) => {
        setListening('');
        onOpenChange(data.open);
      }}
    >
      <DialogTrigger disableButtonEnhancement>
        <Button appearance="subtle">Key bindings</Button>
      </DialogTrigger>
      <DialogSurface>
        <DialogBody>
          <DialogTitle>Key bindings</DialogTitle>
          <DialogContent>
            <p>Choose an action, then press its new key. Shift, Ctrl and Alt can be held.</p>
            <ul className="bindings">
              {actions.map(({ id, name }) => {
                const key = listening === id ? 'Press a key…' : chordLabel(bindings[id]!);
                return (
                  <li key={id}>
                    <span>{name}</span>
                    {conflicts.includes(id) && <span className="binding-conflict">Conflict</span>}
                    <Button
                      aria-label={`${name}: ${key}`}
                      onClick={() => setListening(id)}
                    >
                      {key}
                    </Button>
                  </li>
                );
              })}
            </ul>
            {conflicts.length > 0 && (
              <p
                className="binding-conflict"
                role="alert"
              >
                Some actions share a key. Only the first of them in this list will respond.
              </p>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={onReset}>Reset to defaults</Button>
            <DialogTrigger disableButtonEnhancement>
              <Button appearance="primary">Done</Button>
            </DialogTrigger>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}
