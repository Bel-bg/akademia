import { useState } from 'react';
import { runPseudoTest } from '@/lib/pseudo';
import type { QuestPseudoStep } from '@/lib/types';

/**
 * Éditeur de pseudo-code avec un vrai simulateur d'exécution : contrairement à une simple revue
 * de motifs, le bouton « Exécuter » lance réellement le programme de l'élève (lib/pseudo.ts) sur
 * les scénarios de la mission et affiche une trace ligne par ligne, comme un terminal.
 */
export function PseudoConsole({
  step, value, onChange, disabled,
}: {
  step: QuestPseudoStep;
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
}) {
  const [ran, setRan] = useState<{ label: string; ok: boolean; trace: string[]; outputs: (string | number | boolean)[]; error?: string }[] | null>(null);

  const run = () => {
    const out = step.tests.map((t) => {
      const r = runPseudoTest(value, t);
      return { label: t.label, ok: r.ok, trace: r.trace, outputs: r.outputs as (string | number | boolean)[], error: r.error };
    });
    setRan(out);
  };

  return (
    <>
      <textarea
        className="qx-ed"
        value={value}
        onChange={(e) => { onChange(e.target.value); setRan(null); }}
        disabled={disabled}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        aria-label={`Éditeur : ${step.filename}`}
      />
      {!disabled && (
        <div className="bar" style={{ marginTop: 6 }}>
          <button type="button" onClick={run} disabled={!value.trim()}>▶ Exécuter</button>
        </div>
      )}
      {ran && (
        <div className="qx-term" style={{ marginTop: 10 }}>
          <div className="tb">
            <span className="dots" aria-hidden="true"><i /><i /><i /></span>
            <span className="who"><b>simulateur@{step.filename}</b></span>
          </div>
          <div className="o" role="log" aria-live="polite" aria-label="Trace d'exécution">
            {ran.map((r, i) => (
              <div key={i} style={{ marginBottom: 8 }}>
                <div className="sys">— {r.label} —</div>
                {r.trace.map((line, j) => (
                  <div key={j} style={{ whiteSpace: 'pre-wrap' }}>{line}</div>
                ))}
                {r.outputs.length > 0 && (
                  <div className="sys">Sorties : {r.outputs.map((o) => String(o)).join(' · ')}</div>
                )}
                <div className={r.ok ? 'cmd' : 'err'}>{r.ok ? '✓ conforme à ce qui est attendu' : '✗ ne correspond pas encore à ce qui est attendu'}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
