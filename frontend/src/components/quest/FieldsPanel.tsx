import type { QuestArtifact, QuestFieldsStep } from '@/lib/types';
import { rich } from './rich';

/** Octets en hexadécimal « à la Wireshark » : décalage, 16 octets par ligne, colonne ASCII. */
function hexRows(hex: string): { off: string; bytes: string[]; ascii: string }[] {
  const clean = hex.replace(/[^0-9a-fA-F]/g, '');
  const bytes = clean.match(/../g) ?? [];
  const rows: { off: string; bytes: string[]; ascii: string }[] = [];
  for (let i = 0; i < bytes.length; i += 16) {
    const chunk = bytes.slice(i, i + 16);
    rows.push({
      off: i.toString(16).padStart(4, '0'),
      bytes: chunk,
      ascii: chunk.map((b) => { const c = parseInt(b, 16); return c >= 32 && c < 127 ? String.fromCharCode(c) : '.'; }).join(''),
    });
  }
  return rows;
}

export function ArtifactView({ a }: { a: QuestArtifact }) {
  if (a.kind === 'hex') {
    return (
      <div className="qx-card">
        <h3>{a.title}</h3>
        <pre className="qx-pre" aria-label={`Octets de la trame : ${a.title}`}>
          {hexRows(a.hex).map((r) => `${r.off}  ${r.bytes.slice(0, 8).join(' ').padEnd(23)}  ${r.bytes.slice(8).join(' ').padEnd(23)}  ${r.ascii}`).join('\n')}
        </pre>
        {a.caption && <p className="qx-kb">{a.caption}</p>}
      </div>
    );
  }
  if (a.kind === 'text') return <div className="qx-card"><h3>{a.title}</h3><pre className="qx-pre">{a.text}</pre></div>;
  return (
    <div className="qx-card">
      <h3>{a.title}</h3>
      <div style={{ overflowX: 'auto' }}>
        <table className="qx-tbl">
          <thead><tr>{a.columns.map((c, i) => <th key={i}>{c}</th>)}</tr></thead>
          <tbody>{a.rows.map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j}>{v}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </div>
  );
}

/** Document(s) à analyser puis champs de réponse ; chaque champ est un critère de validation. */
export function FieldsPanel({
  step, values, onChange, disabled, verdict, user,
}: {
  step: QuestFieldsStep;
  values: Record<string, string>;
  onChange: (id: string, v: string) => void;
  disabled?: boolean;
  verdict?: { ok: boolean }[] | null;
  user: string;
}) {
  return (
    <>
      {step.artifact?.map((a, i) => <ArtifactView key={i} a={a} />)}
      <div className="qx-card">
        <h3>Tes réponses</h3>
        <div className="qx-fields">
          {step.fields.map((f, i) => {
            const state = verdict ? (verdict[i]?.ok ? 'ok' : 'ko') : '';
            return (
              <label key={f.id} className={`qx-field ${state}`}>
                <span>{rich(f.label, user)}</span>
                <span className="in">
                  <input
                    value={values[f.id] ?? ''}
                    disabled={disabled}
                    onChange={(e) => onChange(f.id, e.target.value)}
                    placeholder={f.placeholder ?? ''}
                    spellCheck={false}
                    autoCapitalize="off"
                    autoCorrect="off"
                    autoComplete="off"
                  />
                  {f.unit && <em>{f.unit}</em>}
                </span>
              </label>
            );
          })}
        </div>
      </div>
    </>
  );
}
