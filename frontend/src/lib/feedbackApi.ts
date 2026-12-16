import { API_BASE_URL } from '@/data/supabase';
import { getStoredToken } from '@/data/repo';
import type { SuggestionCategory } from '@/lib/team';

// Boîte à idées (côté élève) : lecture de l'interrupteur du bandeau et envoi d'une proposition.
export async function fetchFeedbackEnabled(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/feedback/config`, { cache: 'no-store' });
    if (!res.ok) return false;
    const data = (await res.json()) as { enabled?: boolean };
    return data.enabled === true;
  } catch {
    return false;
  }
}

export interface SuggestionInput {
  message: string;
  category: SuggestionCategory;
  contact?: string;
  path: string;
  /** Champ piège : doit rester vide (les robots le remplissent). */
  website?: string;
}

export class SuggestionError extends Error {}

export interface PublicIdea {
  id: string;
  message: string;
  category: SuggestionCategory;
  status: 'new' | 'read' | 'planned' | 'done';
  username: string;
  votes: number;
  mine: boolean;
  createdAt: string;
}

export async function fetchPublicIdeas(): Promise<PublicIdea[]> {
  try {
    const token = getStoredToken();
    const res = await fetch(`${API_BASE_URL}/feedback/public`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      cache: 'no-store',
    });
    if (!res.ok) return [];
    return (await res.json()) as PublicIdea[];
  } catch {
    return [];
  }
}

export async function voteIdea(id: string): Promise<{ votes: number; mine: boolean }> {
  const token = getStoredToken();
  if (!token) throw new SuggestionError('Connectez-vous pour voter « moi aussi ».');
  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}/feedback/${id}/vote`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    throw new SuggestionError('Impossible de nous joindre pour le moment. Réessayez dans un instant.');
  }
  if (res.ok) return (await res.json()) as { votes: number; mine: boolean };
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  throw new SuggestionError(data.error || 'Oups, le vote n’a pas été pris en compte.');
}

export async function sendSuggestion(input: SuggestionInput): Promise<void> {
  const token = getStoredToken();
  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(input),
    });
  } catch {
    throw new SuggestionError('Impossible de nous joindre pour le moment. Vérifiez votre connexion et réessayez : on ne veut surtout pas perdre votre idée.');
  }
  if (res.ok) return;
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  throw new SuggestionError(data.error || 'Oups, l’envoi n’a pas fonctionné. Réessayez dans un instant.');
}
