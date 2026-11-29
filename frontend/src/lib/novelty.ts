/**
 * Étiquettes « Nouveau » / « Mis à jour » sur les modules et les formations.
 * - « Nouveau » : dérivé de `publishedAt` (dans le contenu), pendant une fenêtre de quelques
 *   semaines — pas de stockage, identique pour tout le monde.
 * - « Mis à jour » : dérivé de `updatedAt` (dans le contenu), comparé à la dernière date vue par
 *   CET utilisateur (stockée en local) — disparaît dès qu'il ouvre le contenu concerné.
 */

const NEW_WINDOW_DAYS = 21;
const SEEN_KEY = 'akademia:content-seen-updates';

export function isRecentlyPublished(publishedAt?: string): boolean {
  if (!publishedAt) return false;
  const t = Date.parse(publishedAt);
  if (Number.isNaN(t)) return false;
  return Date.now() - t < NEW_WINDOW_DAYS * 86_400_000;
}

function readSeen(): Record<string, string> {
  try {
    const raw = localStorage.getItem(SEEN_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function writeSeen(map: Record<string, string>) {
  try { localStorage.setItem(SEEN_KEY, JSON.stringify(map)); } catch { /* stockage indisponible : tant pis */ }
}

export const moduleUpdateKey = (moduleId: string) => `module:${moduleId}`;
export const formationUpdateKey = (moduleId: string, formationId: string) => `formation:${moduleId}:${formationId}`;

/** Vrai si `updatedAt` est postérieur à la dernière visite connue de cet utilisateur pour cette clé. */
export function hasUnseenUpdate(key: string, updatedAt?: string): boolean {
  if (!updatedAt) return false;
  const t = Date.parse(updatedAt);
  if (Number.isNaN(t)) return false;
  const seen = readSeen()[key];
  if (!seen) return true;
  const seenT = Date.parse(seen);
  return Number.isNaN(seenT) || t > seenT;
}

/** À appeler à l'ouverture du module/de la formation, pour effacer l'étiquette « Mis à jour ». */
export function markUpdateSeen(key: string, updatedAt?: string) {
  if (!updatedAt) return;
  const seen = readSeen();
  if (seen[key] === updatedAt) return;
  writeSeen({ ...seen, [key]: updatedAt });
}

/** Nombre d'éléments dont une mise à jour n'a pas encore été vue — pour une pastille de notification. */
export function countUnseenUpdates(items: { key: string; updatedAt?: string }[]): number {
  return items.filter((i) => hasUnseenUpdate(i.key, i.updatedAt)).length;
}
