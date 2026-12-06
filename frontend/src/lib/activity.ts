import { useEffect } from 'react';
import { API_BASE_URL } from '@/data/supabase';
import { getStoredToken } from '@/data/repo';

// Journal d'activité du compte connecté : pages visitées et temps ACTIF passé sur chacune.
// Le temps ne s'écoule que si l'onglet est visible et que l'élève a interagi dans les 2 dernières minutes.
// Les visites sont envoyées par lots (toutes les 30 s, ou quand l'onglet se masque ou se ferme).
type Visit = { path: string; seconds: number; at: string };

const IDLE_MS = 120_000;
const FLUSH_MS = 30_000;
const MAX_BATCH = 50;
const INTERACTIONS = ['pointerdown', 'keydown', 'scroll', 'touchstart', 'mousemove'] as const;

let queue: Visit[] = [];
let current = '';
let visit = { path: '', since: 0, seconds: 0 };
let lastInteraction = Date.now();

function endVisit(): void {
  if (visit.path && visit.seconds >= 2) queue.push({ path: visit.path, seconds: visit.seconds, at: new Date(visit.since).toISOString() });
  visit = { path: '', since: 0, seconds: 0 };
}

function startVisit(path: string): void {
  current = path;
  lastInteraction = Date.now();
  visit = path.startsWith('/centre') ? { path: '', since: 0, seconds: 0 } : { path, since: Date.now(), seconds: 0 };
}

function send(): void {
  const token = getStoredToken();
  if (!token) { queue = []; return; }
  while (queue.length) {
    const visits = queue.splice(0, MAX_BATCH);
    void fetch(`${API_BASE_URL}/me/activity`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ visits }),
      keepalive: true,
    }).catch(() => {});
  }
}

// Appelé juste avant la déconnexion : envoie tout de suite la page en cours et les visites en attente,
// tant que la session est encore valide (après la déconnexion, le serveur refuserait le jeton). N'attend jamais plus de 2 s.
export async function flushActivity(): Promise<void> {
  endVisit();
  const token = getStoredToken();
  if (!token || !queue.length) { queue = []; return; }
  const visits = queue.splice(0, MAX_BATCH);
  try {
    await Promise.race([
      fetch(`${API_BASE_URL}/me/activity`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ visits }), keepalive: true }),
      new Promise((resolve) => window.setTimeout(resolve, 2000)),
    ]);
  } catch {
    /* la déconnexion ne dépend pas du journal */
  }
}

export function useActivityTracker(enabled: boolean, pathname: string): void {
  useEffect(() => {
    if (!enabled) return undefined;
    const touch = () => { lastInteraction = Date.now(); };
    const tick = window.setInterval(() => {
      if (visit.path && document.visibilityState === 'visible' && Date.now() - lastInteraction < IDLE_MS) visit.seconds += 1;
    }, 1000);
    const flush = window.setInterval(send, FLUSH_MS);
    const onHide = () => { endVisit(); send(); };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') onHide();
      else if (current && !visit.path) startVisit(current);
    };
    INTERACTIONS.forEach((e) => window.addEventListener(e, touch, { passive: true }));
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onHide);
    return () => {
      window.clearInterval(tick);
      window.clearInterval(flush);
      INTERACTIONS.forEach((e) => window.removeEventListener(e, touch));
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onHide);
      onHide();
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return undefined;
    startVisit(pathname);
    return () => endVisit();
  }, [enabled, pathname]);
}
