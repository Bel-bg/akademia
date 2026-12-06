import { API_BASE_URL } from '@/data/supabase';

// Audience sans cookie : on n'envoie que le chemin de la page. Le serveur n'enregistre ni IP ni identifiant (voir analyticsService).
let lastPath = '';

export function trackPageView(path: string): void {
  if (path === lastPath || path.startsWith('/centre')) return;
  if (typeof navigator !== 'undefined' && (navigator.doNotTrack === '1' || (window as { doNotTrack?: string }).doNotTrack === '1')) return;
  lastPath = path;
  const url = `${API_BASE_URL}/analytics/hit`;
  const body = JSON.stringify({ path });
  try {
    if (!navigator.sendBeacon?.(url, body)) void fetch(url, { method: 'POST', body, keepalive: true }).catch(() => {});
  } catch {
    /* la mesure d'audience ne doit jamais gêner l'élève */
  }
}
