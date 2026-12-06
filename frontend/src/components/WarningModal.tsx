import { useCallback, useEffect, useState } from 'react';
import { Mascot } from '@/components/Mascot';
import { acknowledgeWarnings, fetchWarnings, type ModerationWarning } from '@/data/warnings';

const POLL_MS = 60_000;

// Avertissement de modération : plein écran, en rouge, impossible à ignorer — l'élève doit confirmer l'avoir lu.
// Il ne passe volontairement pas par la boîte de notifications.
export default function WarningModal() {
  const [warnings, setWarnings] = useState<ModerationWarning[]>([]);
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    if (document.hidden) return;
    try {
      const r = await fetchWarnings();
      setWarnings((current) => (current.length === r.warnings.length && current.every((w, i) => w.id === r.warnings[i]?.id) ? current : r.warnings));
    } catch {
      /* hors ligne ou session expirée : on réessaiera au prochain passage */
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(), POLL_MS);
    const onVisible = () => { if (!document.hidden) void load(); };
    window.addEventListener('focus', onVisible);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', onVisible);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [load]);

  const current = warnings[0];
  useEffect(() => {
    if (!current) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, [current]);

  if (!current) return null;

  const confirm = async () => {
    setSending(true);
    const id = current.id;
    setWarnings((list) => list.filter((w) => w.id !== id));
    try {
      await acknowledgeWarnings([id]);
    } catch {
      /* non enregistré : l'avertissement reviendra au prochain passage */
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] grid place-items-center overflow-y-auto bg-bad/90 p-4 backdrop-blur-sm" role="alertdialog" aria-modal="true" aria-labelledby="warning-title" aria-describedby="warning-reason">
      <div className="w-full max-w-md overflow-hidden rounded-3xl bg-card text-ink shadow-pop">
        <div className="flex items-center gap-3 bg-bad px-6 py-4 text-white">
          <Mascot mood="surprised" size={58} color="#FFFFFF" animate={false} />
          <div>
            <div className="text-xs font-extrabold uppercase tracking-wider opacity-90">Avertissement{warnings.length > 1 ? ` · 1 sur ${warnings.length}` : ''}</div>
            <h2 id="warning-title" className="h-display text-2xl leading-tight">Message de l’équipe Akademia</h2>
          </div>
        </div>
        <div className="p-6">
          <p id="warning-reason" className="rounded-2xl border-2 border-bad/40 bg-bad/10 p-4 text-base font-extrabold text-bad">{current.reason}</p>
          <p className="mt-4 text-sm font-bold text-muted">
            Merci de respecter les règles d’Akademia. Des avertissements répétés peuvent entraîner la suspension, voire le bannissement de ton compte.
          </p>
          <button
            type="button"
            autoFocus
            disabled={sending}
            onClick={() => void confirm()}
            className="btn mt-5 w-full bg-bad text-white shadow-[0_4px_0_0_#B91C1C] hover:brightness-105 active:shadow-none"
          >
            J’ai compris
          </button>
        </div>
      </div>
    </div>
  );
}
