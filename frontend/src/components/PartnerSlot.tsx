import { useEffect, useState } from 'react';
import { API_BASE_URL } from '@/data/supabase';

type Partner = { id: string; title: string; text: string; imageUrl: string | null };

// Emplacement « Partenaire » (sponsoring direct géré depuis le Centre de contrôle).
// Placé uniquement dans des moments de pause : jamais pendant un quiz, un examen ou des flashcards.
export default function PartnerSlot({ placement, className = '' }: { placement: 'accueil' | 'resultats'; className?: string }) {
  const [partner, setPartner] = useState<Partner | null>(null);
  useEffect(() => {
    let alive = true;
    fetch(`${API_BASE_URL}/partners/slot?placement=${placement}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { partner: Partner | null } | null) => { if (alive) setPartner(data?.partner ?? null); })
      .catch(() => {});
    return () => { alive = false; };
  }, [placement]);
  if (!partner) return null;
  return (
    <aside className={className} aria-label="Partenaire">
      <a href={`${API_BASE_URL}/partners/${partner.id}/click`} target="_blank" rel="sponsored noopener noreferrer" className="card flex items-center gap-4 p-4 transition-transform hover:-translate-y-0.5">
        {partner.imageUrl && <img src={partner.imageUrl} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-14 w-14 shrink-0 rounded-2xl object-cover" />}
        <div className="min-w-0 flex-1">
          <span className="inline-block rounded-full bg-soft px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-muted">Partenaire</span>
          <div className="h-display mt-1 truncate text-lg leading-tight">{partner.title}</div>
          <p className="text-sm font-bold text-muted">{partner.text}</p>
        </div>
        <span className="btn btn-soft shrink-0 !px-4 !py-2 text-xs">Découvrir</span>
      </a>
    </aside>
  );
}
