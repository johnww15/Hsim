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
import { useEffect, useState, type ReactNode } from 'react';
import {
  canBind,
  chordLabel,
  chordOf,
  conflictingActions,
  type Bindings,
  type Chord,
} from '../../../../browser/controls';

interface KeyListProps {
  actions: { id: string; name: string }[];
  bindings: Bindings;
  onRebind: (actionId: string, chord: Chord) => void;
  /** Sits after the last key, at the far end of the list. */
  children?: ReactNode;
}

/** Every action and its key, each of which can be changed. */
export function KeyList({ actions, bindings, onRebind, children }: KeyListProps) {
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
    <>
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
        {children && <li className="bindings-end">{children}</li>}
      </ul>
      {conflicts.length > 0 && (
        <p
          className="binding-conflict"
          role="alert"
        >
          Some actions share a key. Only the first of them in this list will respond.
        </p>
      )}
    </>
  );
}

interface KeyBindingsProps extends KeyListProps {
  onReset: () => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function KeyBindings({ onReset, open, onOpenChange, ...list }: KeyBindingsProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(_, data) => onOpenChange(data.open)}
    >
      <DialogSurface>
        <DialogBody>
          <DialogTitle>Key bindings</DialogTitle>
          <DialogContent>
            <KeyList {...list} />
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
