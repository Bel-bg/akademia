import { useEffect, useState } from 'react';
import { PublicStatus, fetchPublicStatus } from '@/lib/adminApi';

// Bannière d'information pilotée depuis le Centre de contrôle (annonce, maintenance, lecture seule).
export default function StatusBanner() {
  const [status, setStatus] = useState<PublicStatus | null>(null);
  useEffect(() => {
    let alive = true;
    const refresh = async () => {
      if (document.hidden) return;
      const s = await fetchPublicStatus();
      if (alive) setStatus(s);
    };
    void refresh();
    const id = window.setInterval(refresh, 60_000);
    return () => { alive = false; window.clearInterval(id); };
  }, []);
  if (!status) return null;
  const text = status.maintenance
    ? 'Akademia est en maintenance. Certaines fonctions sont indisponibles, revenez dans quelques minutes.'
    : status.readOnly
      ? 'Akademia est temporairement en lecture seule : votre progression ne sera pas enregistrée pour le moment.'
      : status.banner || (status.xpBoost ? `Événement : XP ×${status.xpBoost.multiplier} jusqu’à ${new Date(status.xpBoost.until).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} !` : '');
  if (!text) return null;
  return (
    <div role="status" className="sticky top-0 z-40 w-full bg-amber-500 px-4 py-2 text-center text-sm font-medium text-black">
      {text}
    </div>
  );
}
