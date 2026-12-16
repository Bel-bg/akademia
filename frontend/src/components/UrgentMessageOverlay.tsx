import { useEffect, useState } from 'react';
import { fetchPublicStatus, UrgentMessage } from '@/lib/adminApi';

const ACK_KEY = 'akademia:urgent-ack';
const POLL_MS = 15_000;

function readAck(): string {
  try { return localStorage.getItem(ACK_KEY) || ''; } catch { return ''; }
}
function writeAck(id: string) {
  try { localStorage.setItem(ACK_KEY, id); } catch { /* stockage indisponible : la bannière réapparaîtra, sans gravité */ }
}

// Message urgent envoyé depuis le Centre de contrôle : apparaît immédiatement (au prochain sondage) en plein écran,
// fond bleu, et ne peut être refermé qu'en cliquant sur « J'ai compris » — pour une info qui ne doit pas être manquée.
export default function UrgentMessageOverlay() {
  const [message, setMessage] = useState<UrgentMessage | null>(null);

  useEffect(() => {
    let alive = true;
    const refresh = async () => {
      const status = await fetchPublicStatus();
      if (!alive || !status) return;
      const current = status.urgentMessage;
      setMessage(current && current.id !== readAck() ? current : null);
    };
    void refresh();
    const id = window.setInterval(refresh, POLL_MS);
    const onVisible = () => { if (!document.hidden) void refresh(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { alive = false; window.clearInterval(id); document.removeEventListener('visibilitychange', onVisible); };
  }, []);

  useEffect(() => {
    if (!message) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, [message]);

  if (!message) return null;

  const close = () => { writeAck(message.id); setMessage(null); };

  return (
    <div role="alertdialog" aria-modal="true" aria-labelledby="urgent-message-title" className="fixed inset-0 z-[200] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-3xl bg-blue-600 p-6 text-center text-white shadow-2xl">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white/15 text-2xl">📣</div>
        <h2 id="urgent-message-title" className="h-display text-lg">Message important d’Akademia</h2>
        <p className="mt-3 whitespace-pre-wrap text-sm font-bold leading-relaxed text-white/95">{message.text}</p>
        <button type="button" className="btn mt-5 w-full bg-white text-blue-700 shadow-[0_4px_0_0_rgba(0,0,0,0.15)] hover:brightness-105 active:shadow-none" onClick={close}>
          J’ai compris
        </button>
      </div>
    </div>
  );
}
