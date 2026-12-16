import { Check, Cross as X } from '@getpapillon/papicons';
import type { QuestMatchStep } from '@/lib/types';

/**
 * Tableau de bord de classement : chaque élément de la situation (un agent, un flux…) se range
 * dans une catégorie en un clic, plutôt que de saisir une réponse en texte libre.
 */
export function MatchBoard({
  step, values, onChange, disabled, verdict,
}: {
  step: QuestMatchStep;
  values: Record<string, string>;
  onChange: (itemId: string, categoryId: string) => void;
  disabled?: boolean;
  verdict: { ok: boolean; label: string }[] | null;
}) {
  return (
    <div className="qx-card" style={{ marginTop: 10 }}>
      <table className="qx-match">
        <tbody>
          {step.items.map((it) => {
            const chosen = values[it.id];
            const v = verdict?.find((x) => x.label === it.label);
            return (
              <tr key={it.id}>
                <td className="qx-match-item">
                  {it.label}
                  {v && <span className="ic" style={{ marginLeft: 6 }}>{v.ok ? <Check size={13} /> : <X size={13} />}</span>}
                </td>
                <td className="qx-match-cats">
                  {step.categories.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      className={`qx-opt sm ${chosen === c.id ? (verdict ? (v?.ok ? 'ok' : 'ko') : 'sel') : ''}`}
                      disabled={disabled}
                      onClick={() => onChange(it.id, c.id)}
                    >{c.label}</button>
                  ))}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
