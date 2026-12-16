// Client du Centre de contrôle : toutes les routes /api/admin/* attendent le jeton de session signé (obtenu via /admin/login).
const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim().replace(/\/+$/, '') || '/api';

export type UrgentMessage = { id: string; text: string; createdAt: string };
export type Controls = {
  maintenance: boolean; readOnly: boolean; signupsOpen: boolean; banner: string;
  xpMultiplier: number; xpBoostUntil: string | null; leaderboardFrozen: boolean; urgentMessage: UrgentMessage | null;
};
export type ControlsPatch = Partial<Omit<Controls, 'xpBoostUntil' | 'urgentMessage'>> & { xpBoostMinutes?: number; urgentMessage?: string | null };
export type AdminUser = {
  id: string; username: string; email: string | null; programme?: string; annee?: number;
  xp: number; level: number; streak: number; createdAt: string | null; suspended: boolean; status: 'active' | 'suspended' | 'banned'; warnings: number; bannedUntil: string | null;
};
export type UserQuery = {
  q?: string; status?: 'all' | 'active' | 'suspended' | 'banned'; programme?: string; annee?: string;
  sort?: 'xp' | 'level' | 'streak' | 'created' | 'username'; order?: 'asc' | 'desc'; page?: number;
};
export type UsersPage = {
  users: AdminUser[]; total: number; page: number; pages: number; pageSize: number;
  counts: { all: number; suspended: number; banned: number }; programmes: { id: string; label: string; annees: number[] }[];
};
export type BulkResult = { requested: number; done: number; failed: { id: string; error: string }[] };
export type AdminUserDetail = AdminUser & {
  bestStreak: number; lastActive: string | null; characterId: string | null; badges: number; chaptersRead: number; counters: Record<string, number>;
  warningList: { id?: string; at: string; reason: string; ackAt?: string | null }[]; suspension: { at: string; until: string; reason: string } | null; ban: { at: string; reason: string } | null;
};
export type AuditEntry = { at: string; action: string; detail: string };
export type PublicStatus = Pick<Controls, 'maintenance' | 'readOnly' | 'signupsOpen' | 'banner' | 'urgentMessage'> & { xpBoost: { multiplier: number; until: string } | null };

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

export type StorageStatus = { persistent: boolean; backend: string; reason: string };
export type AnalyticsReport = {
  days: { day: string; views: number; visitors: number }[];
  totals: { views: number; visitors: number; views7: number; visitors7: number };
  topPaths: { path: string; views: number }[];
  storage: StorageStatus;
};
export type PartnerPlacement = 'accueil' | 'resultats' | 'public';
export type Partner = {
  id: string; name: string; title: string; text: string; linkUrl: string; imageUrl: string | null; placement: PartnerPlacement;
  startsAt: string | null; endsAt: string | null; active: boolean; weight: number; impressions: number; clicks: number; ctr: number; live: boolean; createdAt: string;
};
export type PartnerInput = Partial<Pick<Partner, 'name' | 'title' | 'text' | 'linkUrl' | 'imageUrl' | 'placement' | 'startsAt' | 'endsAt' | 'active' | 'weight'>>;

export type ActivityAccount = { userId: string; username: string | null; email: string | null; seconds: number; visits: number; days: number; last: string };
export type ActivityJournal = {
  account: { id: string; username: string | null; email: string | null };
  days: { day: string; seconds: number; visits: number; entries: { path: string; seconds: number; at: string }[] }[];
  totals: { seconds: number; visits: number; activeDays: number };
  topPages: { path: string; seconds: number }[];
};

export class AdminAuthError extends Error {
  totpRequired?: boolean;
  constructor(message: string, totpRequired?: boolean) {
    super(message);
    this.totpRequired = totpRequired;
  }
}

export type AdminAuthStatus = { configured: boolean; totpRequired: boolean };
export type AdminLoginResponse = { token: string; expiresAt: string; totpRequired: boolean };

async function call<T>(path: string, token: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...(init.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 || (res.status === 503 && /ADMIN_PASSWORD/.test(String(data?.error)))) {
    throw new AdminAuthError(String(data?.error || 'Accès administrateur requis'), Boolean(data?.totpRequired));
  }
  if (!res.ok) throw new Error(String(data?.error || `Erreur ${res.status}`));
  return data as T;
}

export const adminApi = {
  authStatus: async (): Promise<AdminAuthStatus> => {
    const res = await fetch(`${API_BASE}/admin/auth/status`, { cache: 'no-store' });
    const data = await res.json().catch(() => ({}));
    return { configured: Boolean(data?.configured), totpRequired: Boolean(data?.totpRequired) };
  },
  login: async (password: string, totp = ''): Promise<AdminLoginResponse> => {
    const res = await fetch(`${API_BASE}/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password, ...(totp ? { totp } : {}) }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 || res.status === 503) {
      throw new AdminAuthError(String(data?.error || 'Accès administrateur requis'), Boolean(data?.totpRequired));
    }
    if (!res.ok) throw new Error(String(data?.error || `Erreur ${res.status}`));
    return data as AdminLoginResponse;
  },
  logout: (token: string) =>
    fetch(`${API_BASE}/admin/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    }).catch(() => undefined),
  stats: (pw: string) => call<AdminStats>('/admin/stats', pw),
  controls: (pw: string) => call<{ controls: Controls; audit: AuditEntry[] }>('/admin/controls', pw),
  patchControls: (pw: string, patch: ControlsPatch) =>
    call<{ controls: Controls; audit: AuditEntry[] }>('/admin/controls', pw, { method: 'PATCH', body: JSON.stringify(patch) }),
  users: (pw: string, query: UserQuery) => {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([k, v]) => { if (v !== undefined && v !== '' && v !== 'all') params.set(k, String(v)); });
    return call<UsersPage>(`/admin/users?${params.toString()}`, pw);
  },
  user: (pw: string, id: string) => call<AdminUserDetail>(`/admin/users/${id}`, pw),
  suspend: (pw: string, id: string, days: 0 | 1 | 7 | 30, reason?: string) =>
    call<{ id: string; suspended: boolean }>(`/admin/users/${id}/suspend`, pw, { method: 'POST', body: JSON.stringify({ days, reason }) }),
  ban: (pw: string, id: string, reason: string) =>
    call<{ id: string }>(`/admin/users/${id}/ban`, pw, { method: 'POST', body: JSON.stringify({ reason }) }),
  warn: (pw: string, id: string, reason: string) =>
    call<{ id: string; count: number; escalate: boolean }>(`/admin/users/${id}/warn`, pw, { method: 'POST', body: JSON.stringify({ reason }) }),
  clearWarnings: (pw: string, id: string) => call<{ id: string }>(`/admin/users/${id}/clear-warnings`, pw, { method: 'POST' }),
  grantXp: (pw: string, id: string, amount: number) =>
    call<{ id: string; xp: number; level: number }>(`/admin/users/${id}/xp`, pw, { method: 'POST', body: JSON.stringify({ amount }) }),
  updateProfile: (pw: string, id: string, patch: { username?: string; programme?: string; annee?: number }) =>
    call<{ id: string }>(`/admin/users/${id}`, pw, { method: 'PATCH', body: JSON.stringify(patch) }),
  resetProgress: (pw: string, id: string) => call<{ id: string }>(`/admin/users/${id}/reset-progress`, pw, { method: 'POST' }),
  passwordReset: (pw: string, id: string) => call<{ id: string }>(`/admin/users/${id}/password-reset`, pw, { method: 'POST' }),
  notify: (pw: string, id: string, message: { title: string; body: string }) =>
    call<{ id: string }>(`/admin/users/${id}/notify`, pw, { method: 'POST', body: JSON.stringify(message) }),
  deleteUser: (pw: string, id: string, confirm: string) =>
    call<{ id: string }>(`/admin/users/${id}`, pw, { method: 'DELETE', body: JSON.stringify({ confirm }) }),
  bulk: (pw: string, ids: string[], action: 'suspend' | 'warn' | 'unsuspend' | 'xp' | 'notify', params: Record<string, unknown> = {}) =>
    call<BulkResult>('/admin/users/bulk', pw, { method: 'POST', body: JSON.stringify({ ids, action, params }) }),
  activityOverview: (pw: string, days: number) => call<{ accounts: ActivityAccount[] }>(`/admin/activity?days=${days}`, pw),
  activityJournal: (pw: string, id: string, days: number) => call<ActivityJournal>(`/admin/activity/${id}?days=${days}`, pw),
  analytics: (pw: string, days: number) => call<AnalyticsReport>(`/admin/analytics?days=${days}`, pw),
  partners: (pw: string) => call<{ partners: Partner[]; storage: StorageStatus }>('/admin/partners', pw),
  createPartner: (pw: string, input: PartnerInput) => call<Partner>('/admin/partners', pw, { method: 'POST', body: JSON.stringify(input) }),
  updatePartner: (pw: string, id: string, input: PartnerInput) => call<Partner>(`/admin/partners/${id}`, pw, { method: 'PATCH', body: JSON.stringify(input) }),
  deletePartner: (pw: string, id: string) => call<{ id: string }>(`/admin/partners/${id}`, pw, { method: 'DELETE' }),
  feedback: (pw: string, query: FeedbackQuery) => {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([k, v]) => { if (v !== undefined && v !== '' && v !== 'all') params.set(k, String(v)); });
    return call<FeedbackPage>(`/admin/feedback?${params.toString()}`, pw);
  },
  feedbackSummary: (pw: string) => call<{ counts: FeedbackCounts; enabled: boolean }>('/admin/feedback/summary', pw),
  feedbackEnabled: (pw: string, enabled: boolean) =>
    call<{ enabled: boolean }>('/admin/feedback/settings', pw, { method: 'PATCH', body: JSON.stringify({ enabled }) }),
  feedbackUpdate: (pw: string, id: string, patch: { status?: FeedbackStatus; note?: string }) =>
    call<FeedbackItem>(`/admin/feedback/${id}`, pw, { method: 'PATCH', body: JSON.stringify(patch) }),
  feedbackDelete: (pw: string, id: string) => call<{ id: string }>(`/admin/feedback/${id}`, pw, { method: 'DELETE' }),
  feedbackReply: (pw: string, id: string, message: string) =>
    call<{ item: FeedbackItem }>(`/admin/feedback/${id}/reply`, pw, { method: 'POST', body: JSON.stringify({ message }) }),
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

export async function downloadAccountsCsv(password: string): Promise<Blob> {
  const res = await fetch(`${API_BASE}/admin/users/export.csv`, { headers: { Authorization: `Bearer ${password}` } });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(String(data?.error || `Erreur ${res.status}`));
  }
  return res.blob();
}
