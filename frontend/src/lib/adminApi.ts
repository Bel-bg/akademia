// Client du Centre de contrôle : toutes les routes /api/admin/* attendent le mot de passe administrateur (Bearer).
const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim().replace(/\/+$/, '') || '/api';

export type Controls = {
  maintenance: boolean; readOnly: boolean; signupsOpen: boolean; banner: string;
  xpMultiplier: number; xpBoostUntil: string | null; leaderboardFrozen: boolean;
};
export type ControlsPatch = Partial<Omit<Controls, 'xpBoostUntil'>> & { xpBoostMinutes?: number };
export type AdminUser = {
  id: string; username: string; email: string | null; programme?: string; annee?: number;
  xp: number; level: number; streak: number; createdAt: string | null; suspended: boolean; bannedUntil: string | null;
};
export type AdminUserDetail = AdminUser & {
  bestStreak: number; lastActive: string | null; characterId: string | null; badges: number; chaptersRead: number; counters: Record<string, number>;
};
export type AuditEntry = { at: string; action: string; detail: string };
export type PublicStatus = Pick<Controls, 'maintenance' | 'readOnly' | 'signupsOpen' | 'banner'> & { xpBoost: { multiplier: number; until: string } | null };

export type AdminStats = {
  uptimeFormatted: string;
  system: { nodeVersion: string; processMemory: { rss: string }; totalMemory: string; freeMemory: string };
  persistence: { type: string; isSupabase: boolean };
  summary: {
    totalModules: number; totalChapters: number; totalFlashcards: number; totalQuizQuestions: number;
    totalExams: number; totalUsers: number; totalXp: number; overallHealth: string;
  };
  modules: { id: string; title: string; integrity: { valid: boolean; issues: string[] } }[];
  users: {
    totalUsers: number; ariCount: number; aipCount: number; otherCount: number; totalXp: number; avgXp: number;
    avgLevel: number; maxLevel: number; activeStreaks: number; dailyGoalMetToday: number; totalBadgesUnlocked: number;
  };
  leaderboard: { rank: number; username: string; xp: number; level: number; streak: number }[];
};

export class AdminAuthError extends Error {}

async function call<T>(path: string, password: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${password}`, ...(init.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 || (res.status === 503 && /ADMIN_PASSWORD/.test(String(data?.error)))) {
    throw new AdminAuthError(String(data?.error || 'Accès administrateur requis'));
  }
  if (!res.ok) throw new Error(String(data?.error || `Erreur ${res.status}`));
  return data as T;
}

export const adminApi = {
  stats: (pw: string) => call<AdminStats>('/admin/stats', pw),
  controls: (pw: string) => call<{ controls: Controls; audit: AuditEntry[] }>('/admin/controls', pw),
  patchControls: (pw: string, patch: ControlsPatch) =>
    call<{ controls: Controls; audit: AuditEntry[] }>('/admin/controls', pw, { method: 'PATCH', body: JSON.stringify(patch) }),
  users: (pw: string, q: string) => call<{ users: AdminUser[] }>(`/admin/users?q=${encodeURIComponent(q)}&limit=6`, pw),
  user: (pw: string, id: string) => call<AdminUserDetail>(`/admin/users/${id}`, pw),
  suspend: (pw: string, id: string, days: 0 | 1 | 7 | 30 | 'permanent') =>
    call<{ id: string; suspended: boolean }>(`/admin/users/${id}/suspend`, pw, { method: 'POST', body: JSON.stringify({ days }) }),
  grantXp: (pw: string, id: string, amount: number) =>
    call<{ id: string; xp: number; level: number }>(`/admin/users/${id}/xp`, pw, { method: 'POST', body: JSON.stringify({ amount }) }),
  broadcast: (pw: string, payload: { title: string; body: string; url: string }) =>
    call<{ recipients: number; inbox: number; push: number }>('/admin/broadcast', pw, { method: 'POST', body: JSON.stringify(payload) }),
};

export async function fetchPublicStatus(): Promise<PublicStatus | null> {
  try {
    const res = await fetch(`${API_BASE}/status`, { cache: 'no-store' });
    return res.ok ? ((await res.json()) as PublicStatus) : null;
  } catch {
    return null;
  }
}
