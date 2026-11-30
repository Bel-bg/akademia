import { useEffect, useRef, useState } from 'react';
import type { NetSim } from '@/lib/netsim';
import type { LogEntry } from './SqlConsole';

const KIND_LABEL: Record<string, string> = { router: 'Routeur', switch: 'Commutateur', pc: 'Poste Windows', kali: 'Poste d’audit Linux', server: 'Serveur', internet: 'Internet' };

/** Consoles des équipements du réseau de la mission : un onglet par équipement, chacun avec son historique. */
export function NetConsole({
  sim, devices, active, onSelect, logs, history, onExecute, onNote, disabled,
}: {
  sim: NetSim;
  devices: string[];
  active: string;
  onSelect: (id: string) => void;
  logs: Record<string, LogEntry[]>;
  history: Record<string, string[]>;
  onExecute: (dev: string, line: string) => void;
  onNote: (dev: string, text: string) => void;
  disabled?: boolean;
}) {
  const [text, setText] = useState('');
  const [hi, setHi] = useState(-1);
  const out = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const log = logs[active] ?? [];
  const hist = history[active] ?? [];
  const dev = sim.dev(active);

  useEffect(() => { out.current?.scrollTo({ top: out.current.scrollHeight }); }, [log.length, active]);
  useEffect(() => { setText(''); setHi(-1); }, [active]);

  const submit = () => {
    if (!text.trim() || disabled) return;
    onExecute(active, text);
    setText('');
    setHi(-1);
  };
  return (
    <div className="qx-term" onClick={() => input.current?.focus()}>
      <div className="qx-tabs" role="tablist" aria-label="Équipements">
        {devices.map((id) => {
          const d = sim.dev(id);
          return (
            <button key={id} type="button" role="tab" aria-selected={id === active} className={id === active ? 'on' : ''} onClick={(e) => { e.stopPropagation(); onSelect(id); }}>
              {d.def.label ?? id}
            </button>
          );
        })}
      </div>
      <div className="st">
        <span><b>{dev.def.label ?? dev.id}</b> · {KIND_LABEL[dev.kind]}</span>
        {dev.kind === 'router' || dev.kind === 'switch' ? <span>Tab : compléter · ? : aide</span> : <span>help : liste des commandes</span>}
      </div>
      <div className="o" ref={out} role="log" aria-live="polite" aria-label={`Sortie de la console de ${dev.id}`}>
        {log.map((e) => {
          if (e.kind === 'cmd') return <div key={e.id} className="cmd">{e.text}</div>;
          if (e.kind === 'error') return <div key={e.id} className="err" style={{ whiteSpace: 'pre-wrap' }}>{e.text}</div>;
          if (e.kind === 'sys') return <div key={e.id} className="sys" style={{ whiteSpace: 'pre-wrap' }}>{e.text}</div>;
          return <div key={e.id} style={{ whiteSpace: 'pre' }}>{e.text}</div>;
        })}
      </div>
      <div className="qx-line">
        <span className="pr">{sim.prompt(active)}</span>
        <input
          ref={input}
          value={text}
          disabled={disabled}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          aria-label={`Commande pour ${dev.id}`}
          onChange={(e) => {
            const v = e.target.value;
            if (v.endsWith('?') && (dev.kind === 'router' || dev.kind === 'switch')) { setText(v); window.setTimeout(() => { const c = sim.help(active, v.replace(/\?$/, '')); onNote(active, `${sim.prompt(active)} ${v}\n${c.length ? c.join('   ') : '% Aucune commande possible ici.'}`); setText(v.replace(/\?$/, '')); }, 0); return; }
            setText(v);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') { e.preventDefault(); submit(); }
            else if (e.key === 'Tab') {
              e.preventDefault();
              const words = text.split(/\s+/);
              const partial = text.endsWith(' ') ? '' : words[words.length - 1].toLowerCase();
              const c = sim.help(active, text).filter((x) => !x.startsWith('<'));
              if (c.length === 1) setText(`${text.slice(0, text.length - partial.length)}${c[0]} `);
              else if (c.length > 1) onNote(active, c.join('   '));
            } else if (e.key === 'ArrowUp' && hist.length) {
              e.preventDefault();
              const n = Math.min(hi + 1, hist.length - 1);
              setHi(n);
              setText(hist[hist.length - 1 - n]);
            } else if (e.key === 'ArrowDown' && hi >= 0) {
              e.preventDefault();
              const n = hi - 1;
              setHi(n);
              setText(n < 0 ? '' : hist[hist.length - 1 - n]);
            }
          }}
        />
        <button type="button" className="qx-b" onClick={submit} disabled={disabled || !text.trim()}>Envoyer</button>
      </div>
    </div>
  );
}
