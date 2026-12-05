import { useEffect, useRef, useState } from 'react';
import { getEntry, promptOf, type ShellState } from '@/lib/vshell';
import { NanoEditor } from './NanoEditor';
import type { LogEntry } from './SqlConsole';

/** Console façon terminal : l'étudiant tape des commandes, le mini-shell simulé les exécute. */
export function ShellConsole({
  state, log, history, onExecute, onSaveNano, disabled,
}: {
  state: ShellState;
  log: LogEntry[];
  history: string[];
  onExecute: (line: string) => string | undefined;
  onSaveNano: (path: string, content: string) => string | null;
  disabled?: boolean;
}) {
  const [text, setText] = useState('');
  const [hi, setHi] = useState(-1);
  const [nanoPath, setNanoPath] = useState<string | null>(null);
  const out = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);

  useEffect(() => { out.current?.scrollTo({ top: out.current.scrollHeight }); }, [log.length]);

  const submit = () => {
    if (!text.trim() || disabled) return;
    const path = onExecute(text);
    if (path) setNanoPath(path);
    setText('');
    setHi(-1);
    area.current?.focus();
  };

  // Le champ grandit avec le contenu (commande multi-lignes), comme un vrai terminal qui continue d'écrire à l'écran.
  useEffect(() => {
    const el = area.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [text]);
  useEffect(() => { out.current?.scrollTo({ top: out.current.scrollHeight }); }, [log.length, text]);

  const entry = nanoPath ? getEntry(state, nanoPath) : null;

  return (
    <>
    <div className="qx-term" onClick={() => area.current?.focus()}>
      <div className="tb">
        <span className="dots" aria-hidden="true"><i /><i /><i /></span>
        <span className="who"><b>{state.user}@{state.host}</b></span>
      </div>
      <div className="o" ref={out} role="log" aria-live="polite" aria-label="Sortie du terminal">
        {log.map((e) => {
          if (e.kind === 'cmd') return <div key={e.id} className="cmd">{e.text}</div>;
          if (e.kind === 'error') return <div key={e.id} className="err">{e.text}</div>;
          if (e.kind === 'sys') return <div key={e.id} className="sys">{e.text}</div>;
          return <div key={e.id} style={{ whiteSpace: 'pre-wrap' }}>{e.text}</div>;
        })}
        {!disabled && (
          <div className="in">
            <span className="pr" aria-hidden="true">{promptOf(state)}</span>
            <textarea
              ref={area}
              value={text}
              rows={1}
              className="cmdline"
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              aria-label="Commande à exécuter"
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); }
                else if (e.key === 'ArrowUp' && !text.includes('\n') && history.length) {
                  e.preventDefault();
                  const n = Math.min(hi + 1, history.length - 1);
                  setHi(n);
                  setText(history[history.length - 1 - n]);
                } else if (e.key === 'ArrowDown' && hi >= 0) {
                  e.preventDefault();
                  const n = hi - 1;
                  setHi(n);
                  setText(n < 0 ? '' : history[history.length - 1 - n]);
                }
              }}
            />
          </div>
        )}
      </div>
      <div className="bar">
        <button type="button" onClick={submit} disabled={disabled || !text.trim()}>↵ Exécuter</button>
        <button type="button" onClick={() => setText('')} disabled={!text}>Effacer la saisie</button>
      </div>
    </div>
    {nanoPath && (
      <NanoEditor
        key={nanoPath}
        path={nanoPath}
        initialContent={entry?.kind === 'file' ? entry.content : ''}
        onSave={onSaveNano}
        onClose={() => setNanoPath(null)}
      />
    )}
    </>
  );
}
