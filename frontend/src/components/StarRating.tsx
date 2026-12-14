import { useState } from 'react';
import { useAuth } from '@/state/AuthContext';
import { fetchModuleRatings, ratingKey, RatingError, RatingEntry, RatingSummary, RatingType, sendRating } from '@/lib/ratingApi';

const STAR_PATH =
  'M10 1.8 L12.4 6.7 L17.8 7.5 L13.9 11.3 L14.8 16.7 L10 14.1 L5.2 16.7 L6.1 11.3 L2.2 7.5 L7.6 6.7 Z';

function Star({ size, filled, color }: { size: number; filled: boolean; color: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
      <path
        d={STAR_PATH}
        fill={filled ? color : 'none'}
        stroke={color}
        strokeWidth="1.6"
        strokeLinejoin="round"
        opacity={filled ? 1 : 0.4}
      />
    </svg>
  );
}

/**
 * Affichage seul (lecture) de la moyenne d'un contenu : « ★★★★☆ 4,2 (18) », utilisé sur les cartes
 * de module. Pas de requête réseau ici — on reçoit directement l'entrée déjà chargée.
 */
export function RatingBadge({ entry, size = 13, className }: { entry?: RatingEntry; size?: number; className?: string }) {
  if (!entry || !entry.count) return null;
  const rounded = Math.round(entry.average);
  return (
    <span className={`inline-flex items-center gap-0.5 ${className ?? ''}`} aria-label={`Note moyenne ${entry.average} sur 5, ${entry.count} avis`}>
      <Star size={size} filled color="#F5A524" />
      <span className="font-extrabold text-ink">{entry.average}</span>
      <span className="text-muted">({entry.count})</span>
    </span>
  );
}

/**
 * Widget interactif : 5 étoiles cliquables pour noter un chapitre, une formation ou une quête.
 * S'affiche après la validation du contenu. Nécessite d'être connecté (sinon, invite discrètement
 * à se connecter plutôt que d'afficher une erreur).
 */
export function StarRatingPrompt({
  moduleId,
  type,
  itemId,
  initial,
}: {
  moduleId: string;
  type: RatingType;
  itemId: string;
  initial?: RatingEntry;
}) {
  const { user } = useAuth();
  const [entry, setEntry] = useState<RatingEntry | null>(initial ?? null);
  const [hover, setHover] = useState(0);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!user) {
    return (
      <p className="mt-3 text-xs font-semibold text-muted">
        Connecte-toi pour noter ce contenu et aider les prochains élèves.
      </p>
    );
  }

  const mine = entry?.mine ?? 0;

  const vote = async (stars: number) => {
    if (sending) return;
    setSending(true);
    setError(null);
    try {
      const result = await sendRating(moduleId, type, itemId, stars);
      setEntry(result);
    } catch (e) {
      setError(e instanceof RatingError ? e.message : 'Oups, réessaie dans un instant.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mt-4 flex flex-col items-center gap-1.5">
      <p className="text-xs font-extrabold uppercase tracking-wider text-muted">
        {mine ? 'Ta note' : 'Tu notes ce contenu ?'}
      </p>
      <div className="flex items-center gap-1" role="group" aria-label="Noter de 1 à 5 étoiles">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            disabled={sending}
            className="rounded-md p-1 transition hover:scale-110 disabled:opacity-60"
            onMouseEnter={() => setHover(n)}
            onMouseLeave={() => setHover(0)}
            onClick={() => void vote(n)}
            aria-label={`${n} étoile${n > 1 ? 's' : ''}`}
            aria-pressed={mine === n}
          >
            <Star size={24} filled={(hover || mine) >= n} color="#F5A524" />
          </button>
        ))}
      </div>
      {entry && entry.count > 0 && (
        <p className="text-xs font-semibold text-muted">
          Moyenne : {entry.average}/5 ({entry.count} avis)
        </p>
      )}
      {error && <p className="text-xs font-bold text-bad">{error}</p>}
    </div>
  );
}

export { fetchModuleRatings, ratingKey };
export type { RatingEntry, RatingSummary, RatingType };
