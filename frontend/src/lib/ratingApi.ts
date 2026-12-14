import { API_BASE_URL } from '@/data/supabase';
import { getStoredToken } from '@/data/repo';

// Notes en étoiles (chapitre, formation, quête) : lecture publique des moyennes d'un module,
// envoi d'une note réservé aux élèves connectés.
export type RatingType = 'chapter' | 'formation' | 'quest';

export interface RatingEntry {
  average: number;
  count: number;
  mine: number | null;
}

export type RatingSummary = Record<string, RatingEntry>;

export function ratingKey(type: RatingType, itemId: string): string {
  return `${type}:${itemId}`;
}

export async function fetchModuleRatings(moduleId: string): Promise<RatingSummary> {
  try {
    const token = getStoredToken();
    const res = await fetch(`${API_BASE_URL}/modules/${moduleId}/ratings`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      cache: 'no-store',
    });
    if (!res.ok) return {};
    return (await res.json()) as RatingSummary;
  } catch {
    return {};
  }
}

export class RatingError extends Error {}

export async function sendRating(
  moduleId: string,
  type: RatingType,
  itemId: string,
  stars: number,
): Promise<RatingEntry> {
  const token = getStoredToken();
  if (!token) throw new RatingError('Connecte-toi pour laisser une note.');
  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}/modules/${moduleId}/ratings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ type, itemId, stars }),
    });
  } catch {
    throw new RatingError('Impossible de vous joindre pour le moment. Réessayez dans un instant.');
  }
  if (res.ok) return (await res.json()) as RatingEntry;
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  throw new RatingError(data.error || 'Oups, l’envoi de la note n’a pas fonctionné.');
}
