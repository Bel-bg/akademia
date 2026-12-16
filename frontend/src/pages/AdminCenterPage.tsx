import { FormEvent, ReactNode, useCallback, useEffect, useState } from 'react';
import { Mascot } from '@/components/Mascot';
import { AdminAuthError, FeedbackCategory, FeedbackItem, FeedbackPage, FeedbackStatus, ActivityAccount, ActivityJournal, AnalyticsReport, StorageStatus, AdminStats, Partner, PartnerInput, AdminUserDetail, AuditEntry, Controls, ControlsPatch, UserQuery, UsersPage, adminApi, downloadAccountsCsv } from '@/lib/adminApi';

const KEY = 'akademia:admin-token';
const LEGACY_KEY = 'akademia:admin-pw';
const POLL_MS = 20_000;
const nf = new Intl.NumberFormat('fr-FR');
const fmtDuration = (s: number) => (s < 60 ? `${s} s` : s < 3600 ? `${Math.floor(s / 60)} min${s % 60 ? ` ${String(s % 60).padStart(2, '0')} s` : ''}` : `${Math.floor(s / 3600)} h ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')} min`);
const hhmm = (iso: string) => new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
const dateTime = (iso: string) => new Date(iso).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const DANGER = 'btn bg-bad text-white shadow-[0_4px_0_0_#B91C1C] hover:brightness-105 active:shadow-none';
const FIELD = 'w-full rounded-2xl border-2 border-line bg-soft/50 px-3.5 py-2 text-sm font-bold text-ink outline-none focus:border-brand';
type Section = 'overview' | 'users' | 'content' | 'xp' | 'audience' | 'feedback' | 'partners' | 'comms' | 'system' | 'audit';
const NAV: { id: Section; label: string }[] = [
  { id: 'overview', label: 'Vue d’ensemble' },
  { id: 'users', label: 'Comptes' },
  { id: 'content', label: 'Contenu' },
  { id: 'xp', label: 'XP & classement' },
  { id: 'audience', label: 'Audience' },
  { id: 'feedback', label: 'Suggestions' },
  { id: 'partners', label: 'Partenaires' },
  { id: 'comms', label: 'Communication' },
  { id: 'system', label: 'Système' },
  { id: 'audit', label: 'Journal' },
];
type Say = (text: string, err?: boolean) => void;
type Field = { name: string; label: string; kind: 'text' | 'number' | 'textarea' | 'select' | 'date'; options?: { value: string; label: string }[]; value?: string; max?: number; required?: boolean };
type Ask = { title: string; body?: string; confirm: string; danger?: boolean; fields?: Field[]; requireText?: string; run: (values: Record<string, string>) => void };
type Ctx = { activityFocus: { id: string; username: string } | null; openActivity: (u: { id: string; username: string }) => void; pw: string; stats: AdminStats; controls: Controls; audit: AuditEntry[]; busy: boolean; say: Say; ask: (a: Ask) => void; patch: (c: ControlsPatch, ok: string) => Promise<void>; reload: () => Promise<void>; onIdeas: (n: number) => void };

function readPassword(): string {
  try {
    sessionStorage.removeItem(LEGACY_KEY);
    const saved = sessionStorage.getItem(KEY) || '';
    return saved.startsWith('adm.') ? saved : '';
  } catch {
    return '';
  }
}

const Card = ({ title, action, children, className = '' }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) => (
  <section className={`card p-5 ${className}`}>
    {(title || action) && <div className="mb-3 flex items-center justify-between gap-3"><h2 className="h-display text-lg">{title}</h2>{action}</div>}
    {children}
  </section>
);
const Kpi = ({ label, value, sub, color }: { label: string; value: string; sub?: string; color: string }) => (
  <div className="card relative overflow-hidden p-5">
    <span className="absolute inset-y-0 left-0 w-1.5" style={{ background: color }} />
    <div className="text-xs font-extrabold uppercase tracking-wide text-muted">{label}</div>
    <div className="h-display mt-1 text-3xl">{value}</div>
    {sub && <div className="mt-0.5 text-xs font-bold text-muted">{sub}</div>}
  </div>
);
const Switch = ({ checked, onChange, label, disabled }: { checked: boolean; onChange: () => void; label: string; disabled?: boolean }) => (
  <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={onChange}
    className={`relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-50 ${checked ? 'bg-brand' : 'bg-line'}`}>
    <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? 'left-6' : 'left-1'}`} />
  </button>
);
const Setting = ({ title, text, children }: { title: string; text: string; children: ReactNode }) => (
  <div className="flex items-center justify-between gap-4 border-b border-line/70 py-3 last:border-0">
    <div><div className="font-extrabold">{title}</div><div className="text-xs font-bold text-muted">{text}</div></div>
    {children}
  </div>
);
const Pill = ({ tone, children }: { tone: 'good' | 'bad' | 'warn' | 'soft'; children: ReactNode }) => {
  const cls = { good: 'bg-good/15 text-good', bad: 'bg-bad/15 text-bad', warn: 'bg-accent/25 text-ink', soft: 'bg-soft text-ink' }[tone];
  return <span className={`inline-flex rounded-full px-3 py-1 text-xs font-extrabold ${cls}`}>{children}</span>;
};
const Table = ({ head, children }: { head: string[]; children: ReactNode }) => (
  <div className="overflow-x-auto">
    <table className="w-full text-left text-sm">
      <thead><tr className="border-b border-line text-xs uppercase tracking-wide text-muted">{head.map((h) => <th key={h} className="px-2 py-2 font-extrabold">{h}</th>)}</tr></thead>
      <tbody className="font-bold">{children}</tbody>
    </table>
  </div>
);
const StatusPill = ({ s }: { s: 'active' | 'suspended' | 'banned' }) => (s === 'banned' ? <Pill tone="bad">Banni</Pill> : s === 'suspended' ? <Pill tone="warn">Suspendu</Pill> : <Pill tone="good">Actif</Pill>);
const Td = ({ children, right }: { children: ReactNode; right?: boolean }) => <td className={`border-b border-line/50 px-2 py-2.5 ${right ? 'text-right' : ''}`}>{children}</td>;

function Overview({ stats, controls, audit, setSection }: Ctx & { setSection: (s: Section) => void }) {
  const u = stats.users;
  const healthy = stats.modules.filter((m) => m.integrity.valid).length;
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Comptes" value={nf.format(u.totalUsers)} sub={`${u.activeStreaks} séries actives`} color="#1D6FFF" />
        <Kpi label="XP totale" value={nf.format(u.totalXp)} sub={`niveau max ${u.maxLevel}`} color="#FFB020" />
        <Kpi label="Contenu" value={`${nf.format(stats.summary.totalChapters)} chapitres`} sub={`${stats.summary.totalModules} modules`} color="#0D945C" />
        <Kpi label="Intégrité" value={`${healthy}/${stats.modules.length}`} sub="modules sans anomalie" color="#7C3AED" />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="État de la plateforme" action={<button type="button" className="btn btn-soft !px-4 !py-1.5 text-xs" onClick={() => setSection('system')}>Gérer</button>}>
          <Table head={['Service', 'État']}>
            <tr><Td>Message urgent</Td><Td><Pill tone={controls.urgentMessage ? 'bad' : 'soft'}>{controls.urgentMessage ? 'Actif' : 'Aucun'}</Pill></Td></tr>
            <tr><Td>Plateforme</Td><Td><Pill tone={controls.maintenance ? 'warn' : 'good'}>{controls.maintenance ? 'En maintenance' : 'En ligne'}</Pill></Td></tr>
            <tr><Td>Écriture</Td><Td><Pill tone={controls.readOnly ? 'warn' : 'good'}>{controls.readOnly ? 'Lecture seule' : 'Normale'}</Pill></Td></tr>
            <tr><Td>Inscriptions</Td><Td><Pill tone={controls.signupsOpen ? 'good' : 'bad'}>{controls.signupsOpen ? 'Ouvertes' : 'Fermées'}</Pill></Td></tr>
            <tr><Td>Événement XP</Td><Td>{controls.xpMultiplier > 1 && controls.xpBoostUntil ? <Pill tone="warn">×{controls.xpMultiplier} jusqu’à {hhmm(controls.xpBoostUntil)}</Pill> : <Pill tone="soft">Aucun</Pill>}</Td></tr>
            <tr><Td>Classement</Td><Td><Pill tone={controls.leaderboardFrozen ? 'warn' : 'good'}>{controls.leaderboardFrozen ? 'Gelé' : 'En direct'}</Pill></Td></tr>
          </Table>
        </Card>
        <Card title="Activité récente" action={<button type="button" className="btn btn-soft !px-4 !py-1.5 text-xs" onClick={() => setSection('audit')}>Tout voir</button>}>
          {audit.length ? <ul className="divide-y divide-line/60 text-sm font-bold">{audit.slice(0, 6).map((a, i) => <li key={`${a.at}-${i}`} className="flex justify-between gap-3 py-2"><span>{a.detail}</span><span className="shrink-0 text-xs text-muted">{hhmm(a.at)}</span></li>)}</ul> : <p className="text-sm font-bold text-muted">Aucune action enregistrée pour l’instant.</p>}
        </Card>
      </div>
      <Card title="Meilleurs joueurs" action={<button type="button" className="btn btn-soft !px-4 !py-1.5 text-xs" onClick={() => setSection('xp')}>Classement</button>}>
        {stats.leaderboard.length ? <Table head={['#', 'Joueur', 'Niveau', 'XP']}>{stats.leaderboard.slice(0, 5).map((p) => <tr key={p.rank}><Td>{p.rank}</Td><Td>{p.username}</Td><Td>{p.level}</Td><Td>{nf.format(p.xp)}</Td></tr>)}</Table> : <p className="text-sm font-bold text-muted">Aucun joueur classé.</p>}
      </Card>
    </div>
  );
}

function UsersSection({ pw, controls, busy, say, ask, patch, reload, openActivity }: Ctx) {
  const [query, setQuery] = useState<UserQuery>({ status: 'all', sort: 'xp', order: 'desc', page: 1 });
  const [text, setText] = useState('');
  const [data, setData] = useState<UsersPage | null>(null);
  const [problem, setProblem] = useState('');
  const [sel, setSel] = useState<AdminUserDetail | null>(null);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [working, setWorking] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => setQuery((q) => (q.q === text || (!q.q && !text) ? q : { ...q, q: text, page: 1 })), 300);
    return () => window.clearTimeout(t);
  }, [text]);
  const fetchList = useCallback(async () => {
    try { setData(await adminApi.users(pw, query)); setProblem(''); } catch (e) { setProblem(e instanceof Error ? e.message : 'Chargement impossible'); }
  }, [pw, query]);
  useEffect(() => { void fetchList(); }, [fetchList]);
  const filter = (change: Partial<UserQuery>) => setQuery((q) => ({ ...q, ...change, page: 1 }));

  const programmes = data?.programmes ?? [];
  const programmeOptions = programmes.map((p) => ({ value: p.id, label: `${p.id} — ${p.label}` }));
  const users = data?.users ?? [];
  const ids = [...checked];
  const allOnPage = users.length > 0 && users.every((u) => checked.has(u.id));

  const openUser = async (id: string) => {
    try { setSel(await adminApi.user(pw, id)); } catch (e) { say(e instanceof Error ? e.message : 'Fiche introuvable', true); }
  };
  const run = async (job: () => Promise<unknown>, ok: string, after?: () => void) => {
    setWorking(true);
    try {
      await job();
      say(ok);
      after?.();
      if (sel && !after) setSel(await adminApi.user(pw, sel.id).catch(() => null));
      void fetchList();
      void reload();
    } catch (e) {
      say(e instanceof Error ? e.message : 'Action refusée', true);
    } finally {
      setWorking(false);
    }
  };
  const runBulk = async (action: 'suspend' | 'warn' | 'unsuspend' | 'xp' | 'notify', params: Record<string, unknown>, ok: string) => {
    setWorking(true);
    try {
      const r = await adminApi.bulk(pw, ids, action, params);
      say(`${ok} : ${r.done}/${r.requested} compte(s)${r.failed.length ? `, ${r.failed.length} échec(s)` : ''}`, r.failed.length > 0);
      setChecked(new Set());
      void fetchList();
      void reload();
    } catch (e) {
      say(e instanceof Error ? e.message : 'Action groupée refusée', true);
    } finally {
      setWorking(false);
    }
  };
  const exportCsv = async () => {
    try {
      const url = URL.createObjectURL(await downloadAccountsCsv(pw));
      const a = document.createElement('a');
      a.href = url; a.download = 'akademia-comptes.csv'; a.click();
      URL.revokeObjectURL(url);
      say('Export CSV téléchargé');
      void reload();
    } catch (e) { say(e instanceof Error ? e.message : 'Export impossible', true); }
  };
  const toggle = (id: string) => setChecked((c) => { const n = new Set(c); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const durations = [{ value: '1', label: '1 jour' }, { value: '7', label: '7 jours' }, { value: '30', label: '30 jours' }];
  const dayValue = (v: string) => Number(v) as 1 | 7 | 30;
  const reasonField = { name: 'reason', label: 'Motif (conservé dans le dossier et le journal)', kind: 'textarea' as const, max: 300, required: true };
  const xpField = { name: 'amount', label: 'XP à offrir (1 à 10 000)', kind: 'number' as const, value: '100', required: true };
  const msgFields = [{ name: 'title', label: 'Titre', kind: 'text' as const, max: 80, required: true }, { name: 'body', label: 'Message', kind: 'textarea' as const, max: 240, required: true }];

  const warn = async (id: string, reason: string) => {
    setWorking(true);
    try {
      const r = await adminApi.warn(pw, id, reason);
      say(`Avertissement n°${r.count} enregistré : il s’affichera à l’écran de l’élève.${r.escalate ? ' 3 avertissements ou plus : pense à suspendre le compte.' : ''}`);
      if (sel) setSel(await adminApi.user(pw, sel.id).catch(() => null));
      void fetchList();
      void reload();
    } catch (e) {
      say(e instanceof Error ? e.message : 'Avertissement refusé', true);
    } finally {
      setWorking(false);
    }
  };

  const sheet = sel ? [['E-mail', sel.email || '—'], ['Cursus', `${sel.programme || '—'} · année ${sel.annee ?? '—'}`], ['XP · niveau', `${nf.format(sel.xp)} · ${sel.level}`], ['Série · record', `${sel.streak} · ${sel.bestStreak}`], ['Avertissements', String(sel.warnings)], ['Badges', String(sel.badges)], ['Chapitres lus', String(sel.chaptersRead)], ['Dernière activité', sel.lastActive || '—'], ['Inscrit le', sel.createdAt ? new Date(sel.createdAt).toLocaleDateString('fr-FR') : '—']] : [];
  const act = 'btn btn-soft w-full !justify-start text-left';

  return (
    <div className="space-y-5">
      <Card>
        <Setting title="Inscriptions" text="Autoriser la création de nouveaux comptes.">
          <Switch label="Inscriptions ouvertes" checked={controls.signupsOpen} disabled={busy}
            onChange={() => controls.signupsOpen
              ? ask({ title: 'Fermer les inscriptions ?', body: 'Plus aucun nouveau compte ne pourra être créé.', confirm: 'Fermer', danger: true, run: () => void patch({ signupsOpen: false }, 'Inscriptions fermées') })
              : void patch({ signupsOpen: true }, 'Inscriptions rouvertes')} />
        </Setting>
      </Card>
      <Card title={data ? `Tous les comptes (${nf.format(data.counts.all)})` : 'Tous les comptes'}
        action={<div className="flex items-center gap-2">{data && data.counts.suspended > 0 && <Pill tone="warn">{data.counts.suspended} suspendu(s)</Pill>}{data && data.counts.banned > 0 && <Pill tone="bad">{data.counts.banned} banni(s)</Pill>}<button type="button" className="btn btn-soft !px-4 !py-1.5 text-xs" onClick={() => void exportCsv()}>Exporter en CSV</button></div>}>
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
          <input className={FIELD} aria-label="Rechercher un compte" placeholder="Pseudo ou e-mail" value={text} onChange={(e) => setText(e.target.value)} />
          <select className={FIELD} aria-label="Statut" value={query.status} onChange={(e) => filter({ status: e.target.value as UserQuery['status'] })}>
            <option value="all">Tous les statuts</option><option value="active">Actifs</option><option value="suspended">Suspendus</option><option value="banned">Bannis</option>
          </select>
          <select className={FIELD} aria-label="Programme" value={query.programme || ''} onChange={(e) => filter({ programme: e.target.value })}>
            <option value="">Tous les programmes</option>{programmeOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <select className={FIELD} aria-label="Année" value={query.annee || ''} onChange={(e) => filter({ annee: e.target.value })}>
            <option value="">Toutes les années</option><option value="1">1re année</option><option value="2">2e année</option><option value="3">3e année</option>
          </select>
          <select className={FIELD} aria-label="Tri" value={`${query.sort}:${query.order}`} onChange={(e) => { const [sort, order] = e.target.value.split(':'); filter({ sort: sort as UserQuery['sort'], order: order as UserQuery['order'] }); }}>
            <option value="xp:desc">Plus d’XP</option><option value="xp:asc">Moins d’XP</option><option value="created:desc">Plus récents</option><option value="created:asc">Plus anciens</option><option value="username:asc">Pseudo A→Z</option><option value="streak:desc">Meilleure série</option><option value="level:desc">Niveau le plus haut</option>
          </select>
        </div>
      </Card>
      {ids.length > 0 && (
        <div className="card flex flex-wrap items-center gap-2 border-brand/40 bg-soft/60 p-3" role="region" aria-label="Actions groupées">
          <span className="px-2 text-sm font-extrabold">{ids.length} sélectionné(s)</span>
          <button type="button" className="btn btn-soft !px-4 !py-2 text-xs" disabled={working} onClick={() => ask({ title: `Avertir ${ids.length} compte(s)`, body: 'Chaque élève verra l’avertissement en plein écran, en rouge, à sa prochaine ouverture d’Akademia. Il est aussi ajouté à son dossier.', confirm: 'Envoyer l’avertissement', fields: [reasonField], run: (v) => void runBulk('warn', { reason: v.reason }, 'Avertissement envoyé') })}>Avertir</button>
          <button type="button" className={`${DANGER} !px-4 !py-2 text-xs`} disabled={working} onClick={() => ask({ title: `Suspendre ${ids.length} compte(s) ?`, confirm: 'Suspendre', danger: true, fields: [{ name: 'days', label: 'Durée', kind: 'select', options: durations, value: '7' }, reasonField], run: (v) => void runBulk('suspend', { days: Number(v.days), reason: v.reason }, 'Suspension') })}>Suspendre</button>
          <button type="button" className="btn btn-good !px-4 !py-2 text-xs" disabled={working} onClick={() => ask({ title: `Réactiver ${ids.length} compte(s) ?`, confirm: 'Réactiver', run: () => void runBulk('unsuspend', {}, 'Réactivation') })}>Réactiver</button>
          <button type="button" className="btn btn-primary !px-4 !py-2 text-xs" disabled={working} onClick={() => ask({ title: `Offrir de l’XP à ${ids.length} compte(s)`, body: 'Cette XP ne peut pas être retirée ensuite.', confirm: 'Offrir', fields: [xpField], run: (v) => void runBulk('xp', { amount: Number(v.amount) }, 'XP offerte') })}>Offrir de l’XP</button>
          <button type="button" className="btn btn-soft !px-4 !py-2 text-xs" disabled={working} onClick={() => ask({ title: `Écrire à ${ids.length} compte(s)`, confirm: 'Envoyer', fields: msgFields, run: (v) => void runBulk('notify', { title: v.title, body: v.body }, 'Message envoyé') })}>Envoyer un message</button>
          <button type="button" className="btn btn-ghost !px-4 !py-2 text-xs" onClick={() => setChecked(new Set())}>Tout désélectionner</button>
        </div>
      )}
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          {problem ? <p className="text-sm font-bold text-muted">{problem}</p> : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead><tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
                    <th className="w-8 px-2 py-2"><input type="checkbox" aria-label="Tout sélectionner sur cette page" checked={allOnPage} onChange={() => setChecked((c) => { const n = new Set(c); users.forEach((u) => (allOnPage ? n.delete(u.id) : n.add(u.id))); return n; })} /></th>
                    {['Compte', 'Cursus', 'Niveau', 'XP', 'Série', 'Avert.', 'Statut'].map((h) => <th key={h} className="px-2 py-2 font-extrabold">{h}</th>)}
                  </tr></thead>
                  <tbody className="font-bold">
                    {users.map((u) => (
                      <tr key={u.id} className={sel?.id === u.id ? 'bg-soft/60' : ''}>
                        <Td><input type="checkbox" aria-label={`Sélectionner ${u.username}`} checked={checked.has(u.id)} onChange={() => toggle(u.id)} /></Td>
                        <Td><button type="button" className="text-left font-extrabold text-brand hover:underline" onClick={() => void openUser(u.id)}>{u.username}</button><div className="text-xs font-bold text-muted">{u.email || '—'}</div></Td>
                        <Td>{u.programme || '—'} · {u.annee ?? '—'}</Td><Td>{u.level}</Td><Td>{nf.format(u.xp)}</Td><Td>{u.streak}</Td><Td>{u.warnings ? <Pill tone="warn">⚠ {u.warnings}</Pill> : '—'}</Td>
                        <Td><StatusPill s={u.status} /></Td>
                      </tr>
                    ))}
                    {data && !users.length && <tr><td colSpan={8} className="px-2 py-6 text-center text-muted">Aucun compte ne correspond à ces filtres.</td></tr>}
                  </tbody>
                </table>
              </div>
              {data && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm font-bold">
                  <span className="text-muted">{nf.format(data.total)} compte(s) · page {data.page} / {data.pages}</span>
                  <span className="flex gap-2">
                    <button type="button" className="btn btn-soft !px-4 !py-1.5 text-xs" disabled={data.page <= 1} onClick={() => setQuery((q) => ({ ...q, page: data.page - 1 }))}>Précédent</button>
                    <button type="button" className="btn btn-soft !px-4 !py-1.5 text-xs" disabled={data.page >= data.pages} onClick={() => setQuery((q) => ({ ...q, page: data.page + 1 }))}>Suivant</button>
                  </span>
                </div>
              )}
            </>
          )}
        </Card>
        <Card title={sel ? sel.username : 'Fiche élève'} className="self-start lg:sticky lg:top-24">
          {!sel ? <p className="text-sm font-bold text-muted">Choisis un compte dans la liste pour voir sa fiche et agir dessus.</p> : (
            <div className="space-y-4">
              <div className="flex items-center justify-between"><span /><StatusPill s={sel.status} /></div>
              {(sel.ban || sel.suspension) && <p className="rounded-2xl bg-bad/10 p-3 text-xs font-bold text-bad">{sel.ban ? `Banni le ${new Date(sel.ban.at).toLocaleDateString('fr-FR')} : ${sel.ban.reason}` : sel.suspension ? `Suspendu jusqu’au ${new Date(sel.suspension.until).toLocaleDateString('fr-FR')} : ${sel.suspension.reason}` : ''}</p>}
              <dl className="space-y-1.5 text-sm font-bold">
                {sheet.map(([k, v]) => <div key={k} className="flex justify-between gap-3"><dt className="text-muted">{k}</dt><dd className="text-right">{v}</dd></div>)}
              </dl>
              {sel.warningList.length > 0 && (
                <div className="rounded-2xl bg-accent/15 p-3">
                  <div className="mb-1 flex items-center justify-between"><span className="text-xs font-extrabold uppercase tracking-wide">Derniers avertissements</span>
                    <button type="button" className="text-xs font-extrabold text-brand hover:underline" disabled={working} onClick={() => ask({ title: 'Effacer les avertissements ?', body: `Le dossier de ${sel.username} ne contiendra plus aucun avertissement.`, confirm: 'Effacer', run: () => void run(() => adminApi.clearWarnings(pw, sel.id), 'Avertissements effacés') })}>Effacer</button></div>
                  <ul className="space-y-1 text-xs font-bold">{sel.warningList.slice(0, 3).map((w) => <li key={w.at}><span className="text-muted">{new Date(w.at).toLocaleDateString('fr-FR')} · </span>{w.reason} <span className={w.ackAt ? 'text-good' : 'text-bad'}>({w.ackAt ? 'lu par l’élève' : 'pas encore vu'})</span></li>)}</ul>
                </div>
              )}
              <div className="space-y-2">
                <button type="button" className={act} disabled={working} onClick={() => ask({ title: `Avertir ${sel.username}`, body: 'L’avertissement s’affiche en plein écran, en rouge, à la prochaine ouverture d’Akademia par l’élève, jusqu’à ce qu’il confirme l’avoir lu. Il est aussi ajouté à son dossier.', confirm: 'Envoyer l’avertissement', fields: [reasonField], run: (v) => void warn(sel.id, v.reason) })}>Envoyer un avertissement</button>
                <button type="button" className={act} disabled={working} onClick={() => ask({ title: 'Modifier le profil', confirm: 'Enregistrer', fields: [{ name: 'username', label: 'Pseudo', kind: 'text', value: sel.username, max: 24 }, { name: 'programme', label: 'Programme', kind: 'select', options: programmeOptions, value: sel.programme }, { name: 'annee', label: 'Année', kind: 'select', options: [1, 2, 3].map((n) => ({ value: String(n), label: `${n === 1 ? '1re' : `${n}e`} année` })), value: String(sel.annee ?? 3) }], run: (v) => void run(() => adminApi.updateProfile(pw, sel.id, { username: v.username, programme: v.programme, annee: Number(v.annee) }), 'Profil modifié') })}>Modifier le profil</button>
                <button type="button" className={act} onClick={() => openActivity({ id: sel.id, username: sel.username })}>Journal d’activité</button>
                <button type="button" className={act} disabled={working} onClick={() => ask({ title: `Offrir de l’XP à ${sel.username}`, body: 'Cette XP ne peut pas être retirée ensuite.', confirm: 'Offrir', fields: [xpField], run: (v) => void run(() => adminApi.grantXp(pw, sel.id, Number(v.amount)), `${v.amount} XP offerts`) })}>Offrir de l’XP</button>
                <button type="button" className={act} disabled={working} onClick={() => ask({ title: `Écrire à ${sel.username}`, confirm: 'Envoyer', fields: msgFields, run: (v) => void run(() => adminApi.notify(pw, sel.id, { title: v.title, body: v.body }), 'Message envoyé') })}>Envoyer un message</button>
                <button type="button" className={act} disabled={working || !sel.email} onClick={() => ask({ title: 'Envoyer le lien de réinitialisation ?', body: `${sel.username} recevra un e-mail pour choisir un nouveau mot de passe.`, confirm: 'Envoyer', run: () => void run(() => adminApi.passwordReset(pw, sel.id), 'E-mail de réinitialisation envoyé') })}>Réinitialiser le mot de passe</button>
                {sel.suspended
                  ? <button type="button" className="btn btn-good w-full" disabled={working} onClick={() => ask({ title: sel.status === 'banned' ? 'Lever le bannissement ?' : 'Réactiver ce compte ?', body: `${sel.username} pourra de nouveau se connecter.`, confirm: 'Réactiver', run: () => void run(() => adminApi.suspend(pw, sel.id, 0), 'Compte réactivé') })}>{sel.status === 'banned' ? 'Lever le bannissement' : 'Réactiver le compte'}</button>
                  : <>
                    <button type="button" className={`${DANGER} w-full`} disabled={working} onClick={() => ask({ title: 'Suspendre ce compte ?', body: `${sel.username} ne pourra plus se connecter pendant la durée choisie. Sa session actuelle expire d’elle-même.`, confirm: 'Suspendre', danger: true, fields: [{ name: 'days', label: 'Durée', kind: 'select', options: durations, value: '7' }, reasonField], run: (v) => void run(() => adminApi.suspend(pw, sel.id, dayValue(v.days), v.reason), 'Compte suspendu') })}>Suspendre le compte</button>
                    <button type="button" className={`${DANGER} w-full`} disabled={working} onClick={() => ask({ title: 'Bannir définitivement ?', body: `${sel.username} ne pourra plus jamais se connecter, sauf si tu lèves le bannissement ici.`, confirm: 'Bannir', danger: true, fields: [reasonField], requireText: sel.username, run: (v) => void run(() => adminApi.ban(pw, sel.id, v.reason), 'Compte banni') })}>Bannir définitivement</button>
                  </>}
              </div>
              <div className="space-y-2 border-t border-line pt-3">
                <div className="text-xs font-extrabold uppercase tracking-wide text-bad">Zone dangereuse</div>
                <button type="button" className={`${DANGER} w-full`} disabled={working} onClick={() => ask({ title: 'Remettre la progression à zéro ?', body: `L’XP, les badges, les séries et l’historique de ${sel.username} seront effacés. Le compte et le profil sont conservés.`, confirm: 'Remettre à zéro', danger: true, requireText: sel.username, run: () => void run(() => adminApi.resetProgress(pw, sel.id), 'Progression remise à zéro') })}>Remettre la progression à zéro</button>
                <button type="button" className={`${DANGER} w-full`} disabled={working} onClick={() => ask({ title: 'Supprimer définitivement ce compte ?', body: `Le compte de ${sel.username}, sa progression et ses messages seront supprimés. Cette action est irréversible.`, confirm: 'Supprimer', danger: true, requireText: sel.username, run: () => void run(() => adminApi.deleteUser(pw, sel.id, sel.username), 'Compte supprimé', () => setSel(null)) })}>Supprimer le compte</button>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

function AskDialog({ ask, onClose }: { ask: Ask; onClose: () => void }) {
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries((ask.fields || []).map((f) => [f.name, f.value ?? f.options?.[0]?.value ?? ''])));
  const [typed, setTyped] = useState('');
  const missing = (ask.fields || []).some((f) => f.required && !String(values[f.name] ?? '').trim());
  const blocked = missing || (ask.requireText !== undefined && typed !== ask.requireText);
  const hasInput = Boolean(ask.fields?.length) || ask.requireText !== undefined;
  const submit = () => { if (blocked) return; onClose(); ask.run(values); };
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-slate-900/55 p-4 backdrop-blur-sm" onClick={onClose}>
      <form role="dialog" aria-modal="true" aria-labelledby="ask-title" className="card max-h-[90dvh] w-full max-w-md overflow-y-auto p-6 shadow-pop" onClick={(e) => e.stopPropagation()} onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <h2 id="ask-title" className="h-display text-xl">{ask.title}</h2>
        {ask.body && <p className="mt-2 text-sm font-bold text-muted">{ask.body}</p>}
        {(ask.fields || []).map((f, i) => (
          <label key={f.name} className="mt-3 block text-sm font-extrabold">{f.label}
            {f.kind === 'select' ? (
              <select className={`${FIELD} mt-1`} autoFocus={i === 0} value={values[f.name]} onChange={(e) => setValues({ ...values, [f.name]: e.target.value })}>
                {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            ) : f.kind === 'textarea' ? (
              <textarea className={`${FIELD} mt-1`} autoFocus={i === 0} rows={3} maxLength={f.max} value={values[f.name]} onChange={(e) => setValues({ ...values, [f.name]: e.target.value })} />
            ) : (
              <input className={`${FIELD} mt-1`} autoFocus={i === 0} type={f.kind} maxLength={f.max} min={f.kind === 'number' ? 1 : undefined} max={f.kind === 'number' ? 10000 : undefined} value={values[f.name]} onChange={(e) => setValues({ ...values, [f.name]: e.target.value })} />
            )}
          </label>
        ))}
        {ask.requireText !== undefined && (
          <label className="mt-3 block text-sm font-extrabold">Pour confirmer, retape « {ask.requireText} »
            <input className={`${FIELD} mt-1`} autoFocus value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
          </label>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" className="btn btn-soft" autoFocus={!hasInput} onClick={onClose}>Annuler</button>
          <button type="submit" className={ask.danger ? DANGER : 'btn btn-primary'} disabled={blocked}>{ask.confirm}</button>
        </div>
      </form>
    </div>
  );
}

function ContentSection({ stats }: Ctx) {
  const s = stats.summary;
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Chapitres" value={nf.format(s.totalChapters)} color="#0D945C" />
        <Kpi label="Questions de QCM" value={nf.format(s.totalQuizQuestions)} color="#1D6FFF" />
        <Kpi label="Cartes mémoire" value={nf.format(s.totalFlashcards)} color="#DB2777" />
        <Kpi label="Épreuves" value={nf.format(s.totalExams)} color="#7C3AED" />
      </div>
      <Card title="Intégrité des modules">
        <Table head={['Module', 'État']}>
          {stats.modules.map((m) => <tr key={m.id}><Td>{m.title}</Td><Td>{m.integrity.valid ? <Pill tone="good">OK</Pill> : <Pill tone="bad">{m.integrity.issues.join(', ')}</Pill>}</Td></tr>)}
        </Table>
      </Card>
    </div>
  );
}

function XpSection({ stats, controls, busy, ask, patch }: Ctx) {
  const u = stats.users;
  const [mult, setMult] = useState(2);
  const [minutes, setMinutes] = useState(120);
  const active = controls.xpMultiplier > 1;
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="XP totale" value={nf.format(u.totalXp)} color="#FFB020" />
        <Kpi label="XP moyenne" value={nf.format(Math.round(u.avgXp))} sub={`niveau moyen ${u.avgLevel}`} color="#1D6FFF" />
        <Kpi label="Niveau maximum" value={String(u.maxLevel)} color="#7C3AED" />
        <Kpi label="Badges débloqués" value={nf.format(u.totalBadgesUnlocked)} color="#0D945C" />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Événement XP" action={active && controls.xpBoostUntil ? <Pill tone="warn">×{controls.xpMultiplier} jusqu’à {hhmm(controls.xpBoostUntil)}</Pill> : <Pill tone="soft">Aucun</Pill>}>
          <p className="mb-3 text-sm font-bold text-muted">Multiplie l’XP gagnée par tous les élèves pendant une durée limitée. Il s’arrête tout seul.</p>
          <label className="block text-sm font-extrabold">Multiplicateur : ×{mult}
            <input type="range" min={1.5} max={5} step={0.5} value={mult} onChange={(e) => setMult(Number(e.target.value))} className="mt-1 w-full accent-[rgb(var(--brand))]" />
          </label>
          <label className="mt-3 block text-sm font-extrabold">Durée : {minutes >= 60 ? `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60} min` : ''}` : `${minutes} min`}
            <input type="range" min={15} max={1440} step={15} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} className="mt-1 w-full accent-[rgb(var(--brand))]" />
          </label>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary" disabled={busy} onClick={() => ask({ title: `Lancer l’événement ×${mult} ?`, body: `Tous les élèves gagneront ${mult} fois plus d’XP pendant ${minutes} minutes.`, confirm: 'Lancer', run: () => void patch({ xpMultiplier: mult, xpBoostMinutes: minutes }, `Événement XP ×${mult} lancé`) })}>{active ? 'Remplacer l’événement' : 'Lancer l’événement'}</button>
            {active && <button type="button" className={DANGER} disabled={busy} onClick={() => void patch({ xpMultiplier: 1 }, 'Événement XP arrêté')}>Arrêter maintenant</button>}
          </div>
        </Card>
        <Card title="Classement" action={<Pill tone={controls.leaderboardFrozen ? 'warn' : 'good'}>{controls.leaderboardFrozen ? 'Gelé' : 'En direct'}</Pill>}>
          <Setting title="Geler le classement" text="Capture immédiatement tous les scores actuels et fige le classement jusqu’au dégel.">
            <Switch label="Geler le classement" checked={controls.leaderboardFrozen} disabled={busy}
              onChange={() => controls.leaderboardFrozen ? void patch({ leaderboardFrozen: false }, 'Classement dégelé') : ask({ title: 'Geler le classement ?', body: 'Les élèves ne verront plus les changements de rang.', confirm: 'Geler', danger: true, run: () => void patch({ leaderboardFrozen: true }, 'Classement gelé') })} />
          </Setting>
          <div className="mt-3">
            {stats.leaderboard.length ? <Table head={['#', 'Joueur', 'Niveau', 'XP']}>{stats.leaderboard.slice(0, 10).map((p) => <tr key={p.rank}><Td>{p.rank}</Td><Td>{p.username}</Td><Td>{p.level}</Td><Td>{nf.format(p.xp)}</Td></tr>)}</Table> : <p className="text-sm font-bold text-muted">Aucun joueur classé.</p>}
          </div>
        </Card>
      </div>
    </div>
  );
}

// Explique clairement pourquoi les données ne sont pas conservées, et quoi faire. Le serveur réessaie tout seul toutes les 30 secondes.
function StorageNotice({ storage }: { storage: StorageStatus | null }) {
  if (!storage || storage.persistent) return null;
  const key = /SERVICE_ROLE_KEY/.test(storage.reason);
  return (
    <p role="status" className="rounded-2xl bg-accent/20 p-3 text-sm font-bold">
      Ces données ne sont pas encore conservées : {storage.reason}.{' '}
      {key ? 'Ajoute cette variable dans l’environnement du serveur (Render), puis redéploie.' : 'Vérifie que le script migration-admin-kv.sql a bien été exécuté dans le SQL Editor de Supabase : le serveur réessaie tout seul toutes les 30 secondes, actualise cette page ensuite.'}
    </p>
  );
}

// Journal d'activité des comptes connectés : qui a consulté quelles pages, et combien de temps actif.
function ActivityJournalCard({ pw, say, focus }: { pw: string; say: Say; focus: { id: string; username: string } | null }) {
  const [days, setDays] = useState(7);
  const [accounts, setAccounts] = useState<ActivityAccount[] | null>(null);
  const [filter, setFilter] = useState('');
  const [openId, setOpenId] = useState<string | null>(focus?.id ?? null);
  const [journal, setJournal] = useState<ActivityJournal | null>(null);

  useEffect(() => {
    let alive = true;
    adminApi.activityOverview(pw, days).then((r) => { if (alive) setAccounts(r.accounts); }).catch((e) => say(e instanceof Error ? e.message : 'Journal indisponible', true));
    return () => { alive = false; };
  }, [pw, days, say]);
  useEffect(() => { if (focus) setOpenId(focus.id); }, [focus]);
  useEffect(() => {
    if (!openId) { setJournal(null); return undefined; }
    let alive = true;
    setJournal(null);
    adminApi.activityJournal(pw, openId, Math.max(days, 14)).then((r) => { if (alive) setJournal(r); }).catch((e) => say(e instanceof Error ? e.message : 'Journal indisponible', true));
    return () => { alive = false; };
  }, [pw, openId, days, say]);

  const shown = (accounts ?? []).filter((a) => !filter || `${a.username ?? ''} ${a.email ?? ''} ${a.userId}`.toLowerCase().includes(filter.toLowerCase()));
  const label = (a: { username: string | null; userId?: string; id?: string }) => a.username || `compte ${(a.userId || a.id || '').slice(0, 8)}`;
  // Fusionne les visites successives d'une même page (rechargements, retours d'onglet) pour une lecture plus claire.
  const merged = (entries: ActivityJournal['days'][number]['entries']) => entries.reduce<typeof entries>((acc, e) => {
    const last = acc[acc.length - 1];
    if (last && last.path === e.path && Date.parse(e.at) - (Date.parse(last.at) + last.seconds * 1000) < 300_000) { last.seconds += e.seconds; return acc; }
    acc.push({ ...e });
    return acc;
  }, []);

  return (
    <Card title="Journal d’activité par compte" action={
      <select className={`${FIELD} !w-40`} aria-label="Période" value={days} onChange={(e) => setDays(Number(e.target.value))}>
        <option value={1}>Dernières 24 h</option><option value={7}>7 jours</option><option value={30}>30 jours</option>
      </select>}>
      <div className="grid gap-5 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <input className={FIELD} aria-label="Filtrer les comptes" placeholder="Filtrer par pseudo ou e-mail" value={filter} onChange={(e) => setFilter(e.target.value)} />
          {!accounts ? <p className="mt-3 text-sm font-bold text-muted" role="status">Chargement…</p> : !shown.length ? <p className="mt-3 text-sm font-bold text-muted">Aucune activité enregistrée sur cette période.</p> : (
            <ul className="mt-3 max-h-[28rem] divide-y divide-line/60 overflow-y-auto">
              {shown.map((a) => (
                <li key={a.userId}>
                  <button type="button" onClick={() => setOpenId(a.userId)} aria-pressed={openId === a.userId}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl px-2 py-2.5 text-left hover:bg-soft/60 ${openId === a.userId ? 'bg-soft' : ''}`}>
                    <span className="min-w-0"><span className="block truncate font-extrabold text-brand">{label(a)}</span><span className="block text-xs font-bold text-muted">vu le {dateTime(a.last)} · {a.visits} visite(s)</span></span>
                    <span className="shrink-0 text-sm font-extrabold">{fmtDuration(a.seconds)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="lg:col-span-3">
          {!openId ? <p className="text-sm font-bold text-muted">Choisis un compte pour voir, jour par jour, les pages consultées et le temps actif passé sur chacune.</p> : !journal ? <p className="text-sm font-bold text-muted" role="status">Chargement du journal…</p> : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="h-display text-xl">{label({ username: journal.account.username, id: journal.account.id })}</h3>
                <div className="flex gap-2"><Pill tone="soft">{fmtDuration(journal.totals.seconds)} actif</Pill><Pill tone="soft">{journal.totals.visits} visite(s)</Pill><Pill tone="soft">{journal.totals.activeDays} jour(s)</Pill></div>
              </div>
              {journal.topPages.length > 0 && (
                <div>
                  <div className="mb-1 text-xs font-extrabold uppercase tracking-wide text-muted">Pages où il passe le plus de temps</div>
                  <ul className="space-y-1">{journal.topPages.map((p) => (
                    <li key={p.path} className="flex items-center gap-3 text-sm font-bold"><span className="w-48 shrink-0 truncate">{p.path}</span>
                      <span className="h-2 flex-1 rounded-full bg-soft"><span className="block h-2 rounded-full bg-brand" style={{ width: `${Math.max(4, (p.seconds / journal.topPages[0].seconds) * 100)}%` }} /></span>
                      <span className="w-20 shrink-0 text-right text-muted">{fmtDuration(p.seconds)}</span></li>
                  ))}</ul>
                </div>
              )}
              {!journal.days.length ? <p className="text-sm font-bold text-muted">Aucune visite enregistrée pour ce compte sur la période.</p> : (
                <div className="max-h-96 space-y-4 overflow-y-auto pr-1">
                  {journal.days.map((d) => (
                    <section key={d.day} aria-label={d.day}>
                      <h4 className="sticky top-0 bg-card py-1 text-sm font-extrabold">{new Date(d.day).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })} <span className="font-bold text-muted">· {fmtDuration(d.seconds)} · {d.visits} visite(s)</span></h4>
                      <ul className="divide-y divide-line/50 text-sm font-bold">
                        {merged(d.entries).map((e, i) => (
                          <li key={`${e.at}-${i}`} className="flex items-center gap-3 py-1.5"><span className="w-12 shrink-0 text-muted">{hhmm(e.at)}</span><span className="min-w-0 flex-1 truncate">{e.path}</span><span className="shrink-0 text-muted">{fmtDuration(e.seconds)}</span></li>
                        ))}
                      </ul>
                    </section>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      <p className="mt-4 text-xs font-bold text-muted">Seul le temps actif est compté (onglet visible, interaction dans les 2 dernières minutes). Données minimales : compte, page, durée et heure, sans adresse IP. Conservées 90 jours, visibles par l’administration uniquement, supprimées avec le compte, et annoncées dans la politique de confidentialité.</p>
    </Card>
  );
}

function AudienceSection({ pw, say, activityFocus }: Ctx) {
  const [report, setReport] = useState<AnalyticsReport | null>(null);
  const [rpm, setRpm] = useState(0.5);
  useEffect(() => {
    let alive = true;
    adminApi.analytics(pw, 30).then((r) => { if (alive) setReport(r); }).catch((e) => say(e instanceof Error ? e.message : 'Audience indisponible', true));
    return () => { alive = false; };
  }, [pw, say]);
  if (!report) return <p className="text-sm font-bold text-muted" role="status">Chargement de l’audience…</p>;
  const max = Math.max(1, ...report.days.map((d) => d.views));
  const estimate = (report.totals.views / 1000) * rpm;
  return (
    <div className="space-y-5">
      <StorageNotice storage={report.storage} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Pages vues (7 j)" value={nf.format(report.totals.views7)} color="#1D6FFF" />
        <Kpi label="Visiteurs (7 j)" value={nf.format(report.totals.visitors7)} sub="somme des visiteurs uniques par jour" color="#0D945C" />
        <Kpi label="Pages vues (30 j)" value={nf.format(report.totals.views)} color="#FFB020" />
        <Kpi label="Visiteurs (30 j)" value={nf.format(report.totals.visitors)} sub="somme des visiteurs uniques par jour" color="#7C3AED" />
      </div>
      <Card title="Pages vues par jour (30 derniers jours)">
        <div className="flex h-40 items-end gap-1" role="img" aria-label={`Pages vues par jour, maximum ${max}`}>
          {report.days.map((d) => (
            <div key={d.day} title={`${new Date(d.day).toLocaleDateString('fr-FR')} : ${d.views} vue(s), ${d.visitors} visiteur(s)`} className="flex-1 rounded-t-md bg-brand/80" style={{ height: `${Math.max(2, (d.views / max) * 100)}%` }} />
          ))}
        </div>
        <div className="mt-1 flex justify-between text-xs font-bold text-muted"><span>{new Date(report.days[0].day).toLocaleDateString('fr-FR')}</span><span>aujourd’hui</span></div>
      </Card>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Pages les plus vues">
          {report.topPaths.length ? <Table head={['Page', 'Vues']}>{report.topPaths.map((p) => <tr key={p.path}><Td>{p.path}</Td><Td right>{nf.format(p.views)}</Td></tr>)}</Table> : <p className="text-sm font-bold text-muted">Aucune visite enregistrée pour l’instant.</p>}
        </Card>
        <Card title="Estimation de revenus publicitaires">
          <p className="mb-3 text-sm font-bold text-muted">Revenu estimé = pages vues ÷ 1 000 × revenu pour 1 000 pages vues (RPM). Le RPM est une <b>hypothèse</b> à remplacer par la valeur réelle donnée par ton régie publicitaire.</p>
          <label className="block text-sm font-extrabold">RPM supposé (en $)
            <input className={`${FIELD} mt-1 !w-32`} type="number" min={0} step={0.1} value={rpm} onChange={(e) => setRpm(Math.max(0, Number(e.target.value) || 0))} />
          </label>
          <div className="h-display mt-3 text-3xl">≈ {estimate.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} $</div>
          <div className="text-xs font-bold text-muted">sur les 30 derniers jours, pour {nf.format(report.totals.views)} pages vues</div>
        </Card>
      </div>
      <ActivityJournalCard pw={pw} say={say} focus={activityFocus} />
      <p className="text-xs font-bold text-muted">Mesure sans cookie ni donnée personnelle : seul le chemin de la page est envoyé, le serveur ne garde ni adresse IP ni identifiant. Les robots et les visiteurs avec « Ne pas suivre » ne sont pas comptés.</p>
    </div>
  );
}

const PLACEMENTS = [{ value: 'accueil', label: 'Accueil de l’application' }, { value: 'resultats', label: 'Page des résultats' }, { value: 'public', label: 'Pages publiques (cours)' }];
const WEIGHTS = [{ value: '1', label: 'Normal' }, { value: '3', label: 'Prioritaire' }, { value: '10', label: 'Très prioritaire' }];
const partnerState = (p: Partner): { label: string; tone: 'good' | 'warn' | 'soft' } =>
  !p.active ? { label: 'En pause', tone: 'soft' }
    : p.endsAt && Date.parse(p.endsAt) < Date.now() ? { label: 'Terminée', tone: 'soft' }
    : p.startsAt && Date.parse(p.startsAt) > Date.now() ? { label: 'Programmée', tone: 'warn' }
    : { label: 'En ligne', tone: 'good' };

const FB_STATUS: { id: FeedbackStatus; label: string; tone: 'good' | 'bad' | 'warn' | 'soft' }[] = [
  { id: 'new', label: 'Nouvelle', tone: 'warn' },
  { id: 'read', label: 'Lue', tone: 'soft' },
  { id: 'planned', label: 'Prévue', tone: 'soft' },
  { id: 'done', label: 'Réalisée', tone: 'good' },
  { id: 'archived', label: 'Archivée', tone: 'soft' },
];
const FB_CATEGORY: Record<FeedbackCategory, string> = { idee: '💡 Idée', amelioration: '✨ Amélioration', souci: '🛠️ Souci', autre: '💬 Autre' };

function FeedbackSection({ pw, say, ask, onIdeas }: Ctx) {
  const [data, setData] = useState<FeedbackPage | null>(null);
  const [problem, setProblem] = useState('');
  const [status, setStatus] = useState<'open' | 'all' | FeedbackStatus>('open');
  const [category, setCategory] = useState<'all' | FeedbackCategory>('all');
  const [q, setQ] = useState('');
  const [term, setTerm] = useState('');
  const [page, setPage] = useState(1);
  const [toggling, setToggling] = useState(false);

  useEffect(() => { const id = window.setTimeout(() => { setTerm(q.trim()); setPage(1); }, 300); return () => window.clearTimeout(id); }, [q]);
  const load = useCallback(async () => {
    try {
      const r = await adminApi.feedback(pw, { status, category, q: term, page });
      setData(r); setProblem(''); onIdeas(r.counts.new);
    } catch (e) { setProblem(e instanceof Error ? e.message : 'Chargement impossible'); }
  }, [pw, status, category, term, page, onIdeas]);
  useEffect(() => { void load(); }, [load]);

  const act = async (job: () => Promise<unknown>, ok: string) => {
    try { await job(); say(ok); void load(); } catch (e) { say(e instanceof Error ? e.message : 'Action refusée', true); }
  };
  const toggle = async () => {
    if (!data) return;
    setToggling(true);
    try {
      const r = await adminApi.feedbackEnabled(pw, !data.settings.enabled);
      setData({ ...data, settings: { enabled: r.enabled } });
      say(r.enabled ? 'Le bandeau « Équipe Akademia » est affiché sur toutes les pages.' : 'Le bandeau est désactivé : il disparaît partout.');
    } catch (e) { say(e instanceof Error ? e.message : 'Action refusée', true); } finally { setToggling(false); }
  };

  const counts = data?.counts;
  return (
    <div className="space-y-5">
      <Card title="Bandeau « Équipe Akademia »">
        <Setting title="Inviter les étudiants à proposer des améliorations" text="Un bandeau chaleureux s’affiche en haut de toutes les pages. Tu peux le couper à tout moment : les propositions déjà reçues sont conservées.">
          <Switch checked={Boolean(data?.settings.enabled)} onChange={() => void toggle()} label="Afficher le bandeau de suggestions" disabled={!data || toggling} />
        </Setting>
      </Card>

      <div className="grid gap-4 sm:grid-cols-4">
        <Kpi label="Nouvelles" value={nf.format(counts?.new ?? 0)} sub="à lire" color="#FFB020" />
        <Kpi label="Prévues" value={nf.format(counts?.planned ?? 0)} sub="au programme" color="#1D6FFF" />
        <Kpi label="Réalisées" value={nf.format(counts?.done ?? 0)} sub="grâce à vous" color="#0D945C" />
        <Kpi label="Reçues" value={nf.format(counts?.all ?? 0)} sub="au total" color="#7C3AED" />
      </div>

      <Card title="Propositions reçues">
        <div className="mb-4 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
          <input className={FIELD} type="search" aria-label="Rechercher dans les propositions" placeholder="Rechercher un mot, un pseudo, un e-mail…" value={q} onChange={(e) => setQ(e.target.value)} />
          <select className={FIELD} aria-label="Filtrer par statut" value={status} onChange={(e) => { setStatus(e.target.value as typeof status); setPage(1); }}>
            <option value="open">À traiter</option>
            <option value="all">Toutes</option>
            {FB_STATUS.map((s) => <option key={s.id} value={s.id}>{s.label}s</option>)}
          </select>
          <select className={FIELD} aria-label="Filtrer par type" value={category} onChange={(e) => { setCategory(e.target.value as typeof category); setPage(1); }}>
            <option value="all">Tous les types</option>
            {(Object.keys(FB_CATEGORY) as FeedbackCategory[]).map((c) => <option key={c} value={c}>{FB_CATEGORY[c]}</option>)}
          </select>
        </div>

        {problem ? <p className="text-sm font-bold text-muted">{problem}</p>
          : !data ? <p className="text-sm font-bold text-muted" role="status">Chargement…</p>
          : !data.items.length ? <p className="text-sm font-bold text-muted">{data.counts.all ? 'Aucune proposition ne correspond à ce filtre.' : 'Pas encore de proposition. Dès qu’un étudiant écrira via le bandeau, son message arrivera ici.'}</p>
          : (
            <ul className="space-y-3">
              {data.items.map((i: FeedbackItem) => {
                const st = FB_STATUS.find((s) => s.id === i.status)!;
                return (
                  <li key={i.id} className={`rounded-2xl border-2 p-4 ${i.status === 'new' ? 'border-accent/60 bg-accent/5' : 'border-line'}`}>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-muted">
                      <Pill tone={st.tone}>{st.label}</Pill>
                      <span className="font-extrabold text-ink">{FB_CATEGORY[i.category]}</span>
                      <span>·</span>
                      <span>{i.user ? <>de <span className="font-extrabold text-ink">{i.user.username}</span></> : 'Visiteur'}{i.contact ? ` · ${i.contact}` : ''}</span>
                      <span>·</span><span>{dateTime(i.createdAt)}</span>
                      {i.path && <><span>·</span><span className="font-mono">{i.path}</span></>}
                      {i.repliedAt && <Pill tone="good">Répondu</Pill>}
                    </div>
                    <p className="mt-2 whitespace-pre-wrap break-words text-sm font-bold leading-relaxed text-ink">{i.message}</p>
                    {i.note && <p className="mt-2 rounded-xl bg-soft px-3 py-2 text-xs font-bold text-muted">Note interne : {i.note}</p>}
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {FB_STATUS.filter((s) => s.id !== i.status).map((s) => (
                        <button key={s.id} type="button" className="btn btn-soft !px-3 !py-1 text-xs" onClick={() => void act(() => adminApi.feedbackUpdate(pw, i.id, { status: s.id }), `Marquée « ${s.label.toLowerCase()} »`)}>
                          {s.id === 'archived' ? 'Archiver' : `Marquer ${s.label.toLowerCase()}`}
                        </button>
                      ))}
                      {i.user && (
                        <button type="button" className="btn btn-primary !px-3 !py-1 text-xs" onClick={() => ask({
                          title: `Répondre à ${i.user!.username}`, body: 'Ton message arrive dans ses notifications, signé « Un mot de l’équipe Akademia ».', confirm: 'Envoyer',
                          fields: [{ name: 'message', label: 'Ton message (240 car. max)', kind: 'textarea', max: 240, required: true, value: 'Merci beaucoup pour ton idée, on l’a bien lue et elle nous fait réfléchir. ' }],
                          run: (v) => void act(() => adminApi.feedbackReply(pw, i.id, v.message), 'Réponse envoyée'),
                        })}>Répondre</button>
                      )}
                      <button type="button" className="btn btn-soft !px-3 !py-1 text-xs" onClick={() => ask({
                        title: 'Note interne', body: 'Visible de toi seul.', confirm: 'Enregistrer',
                        fields: [{ name: 'note', label: 'Note (500 car. max)', kind: 'textarea', max: 500, value: i.note }],
                        run: (v) => void act(() => adminApi.feedbackUpdate(pw, i.id, { note: v.note }), 'Note enregistrée'),
                      })}>Note</button>
                      <button type="button" className={`${DANGER} !px-3 !py-1 text-xs`} onClick={() => ask({
                        title: 'Supprimer cette proposition ?', body: 'Cette action est définitive.', confirm: 'Supprimer', danger: true,
                        run: () => void act(() => adminApi.feedbackDelete(pw, i.id), 'Proposition supprimée'),
                      })}>Supprimer</button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

        {data && data.pages > 1 && (
          <div className="mt-4 flex items-center justify-between text-sm font-bold">
            <button type="button" className="btn btn-soft !px-4 !py-1.5 text-xs" disabled={data.page <= 1} onClick={() => setPage(data.page - 1)}>← Précédentes</button>
            <span className="text-muted">Page {data.page} sur {data.pages} · {nf.format(data.total)} proposition{data.total > 1 ? 's' : ''}</span>
            <button type="button" className="btn btn-soft !px-4 !py-1.5 text-xs" disabled={data.page >= data.pages} onClick={() => setPage(data.page + 1)}>Suivantes →</button>
          </div>
        )}
      </Card>
    </div>
  );
}

function PartnersSection({ pw, say, ask }: Ctx) {
  const [list, setList] = useState<Partner[] | null>(null);
  const [storage, setStorage] = useState<StorageStatus | null>(null);
  const [problem, setProblem] = useState('');
  const load = useCallback(async () => {
    try { const r = await adminApi.partners(pw); setList(r.partners); setStorage(r.storage); setProblem(''); } catch (e) { setProblem(e instanceof Error ? e.message : 'Chargement impossible'); }
  }, [pw]);
  useEffect(() => { void load(); }, [load]);
  const act = async (job: () => Promise<unknown>, ok: string) => {
    try { await job(); say(ok); void load(); } catch (e) { say(e instanceof Error ? e.message : 'Action refusée', true); }
  };
  const fields = (p?: Partner) => [
    { name: 'name', label: 'Nom interne (visible de toi seul)', kind: 'text' as const, value: p?.name, max: 60, required: true },
    { name: 'title', label: 'Titre affiché (60 car. max)', kind: 'text' as const, value: p?.title, max: 60, required: true },
    { name: 'text', label: 'Texte affiché (140 car. max)', kind: 'textarea' as const, value: p?.text, max: 140, required: true },
    { name: 'linkUrl', label: 'Lien de destination (https://…)', kind: 'text' as const, value: p?.linkUrl, max: 500, required: true },
    { name: 'imageUrl', label: 'Image (https://…, facultatif)', kind: 'text' as const, value: p?.imageUrl ?? '', max: 500 },
    { name: 'placement', label: 'Emplacement', kind: 'select' as const, options: PLACEMENTS, value: p?.placement ?? 'accueil' },
    { name: 'startsAt', label: 'Début (facultatif)', kind: 'date' as const, value: p?.startsAt?.slice(0, 10) ?? '' },
    { name: 'endsAt', label: 'Fin (facultatif)', kind: 'date' as const, value: p?.endsAt?.slice(0, 10) ?? '' },
    { name: 'weight', label: 'Priorité d’affichage', kind: 'select' as const, options: WEIGHTS, value: String(p?.weight ?? 1) },
  ];
  const toInput = (v: Record<string, string>): PartnerInput => ({
    name: v.name, title: v.title, text: v.text, linkUrl: v.linkUrl, imageUrl: v.imageUrl || null, placement: v.placement as PartnerInput['placement'],
    startsAt: v.startsAt ? `${v.startsAt}T00:00:00Z` : null, endsAt: v.endsAt ? `${v.endsAt}T23:59:59Z` : null, weight: Number(v.weight),
  });
  const totals = (list ?? []).reduce((a, p) => ({ impressions: a.impressions + p.impressions, clicks: a.clicks + p.clicks }), { impressions: 0, clicks: 0 });
  return (
    <div className="space-y-5">
      <StorageNotice storage={storage} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Kpi label="Affichages" value={nf.format(totals.impressions)} color="#1D6FFF" />
        <Kpi label="Clics" value={nf.format(totals.clicks)} color="#0D945C" />
        <Kpi label="Taux de clic" value={`${totals.impressions ? ((totals.clicks / totals.impressions) * 100).toFixed(1) : '0'} %`} color="#FFB020" />
      </div>
      <Card title="Campagnes partenaires" action={<button type="button" className="btn btn-primary !px-4 !py-1.5 text-xs" onClick={() => ask({ title: 'Nouvelle campagne', body: 'Elle s’affichera avec l’étiquette « Partenaire », jamais pendant un quiz ou un examen.', confirm: 'Créer', fields: fields(), run: (v) => void act(() => adminApi.createPartner(pw, toInput(v)), 'Campagne créée') })}>Nouvelle campagne</button>}>
        {problem ? <p className="text-sm font-bold text-muted">{problem}</p> : !list ? <p className="text-sm font-bold text-muted" role="status">Chargement…</p> : !list.length ? <p className="text-sm font-bold text-muted">Aucune campagne. Crée la première pour afficher un sponsor à tes élèves.</p> : (
          <Table head={['Campagne', 'Emplacement', 'Affichages', 'Clics', 'Taux', 'Statut', '']}>
            {list.map((p) => {
              const st = partnerState(p);
              return (
                <tr key={p.id}>
                  <Td><div className="font-extrabold">{p.name}</div><div className="text-xs font-bold text-muted">{p.title}{p.startsAt || p.endsAt ? ` · ${p.startsAt ? new Date(p.startsAt).toLocaleDateString('fr-FR') : '…'} → ${p.endsAt ? new Date(p.endsAt).toLocaleDateString('fr-FR') : '…'}` : ''}</div></Td>
                  <Td>{PLACEMENTS.find((x) => x.value === p.placement)?.label}</Td>
                  <Td>{nf.format(p.impressions)}</Td><Td>{nf.format(p.clicks)}</Td><Td>{p.ctr} %</Td>
                  <Td><Pill tone={st.tone}>{st.label}</Pill></Td>
                  <Td right>
                    <span className="flex justify-end gap-1.5">
                      <button type="button" className="btn btn-soft !px-3 !py-1 text-xs" onClick={() => ask({ title: `Modifier « ${p.name} »`, confirm: 'Enregistrer', fields: fields(p), run: (v) => void act(() => adminApi.updatePartner(pw, p.id, toInput(v)), 'Campagne modifiée') })}>Modifier</button>
                      <button type="button" className="btn btn-soft !px-3 !py-1 text-xs" onClick={() => void act(() => adminApi.updatePartner(pw, p.id, { active: !p.active }), p.active ? 'Campagne mise en pause' : 'Campagne activée')}>{p.active ? 'Pause' : 'Activer'}</button>
                      <button type="button" className={`${DANGER} !px-3 !py-1 text-xs`} onClick={() => ask({ title: `Supprimer « ${p.name} » ?`, body: 'Ses statistiques seront perdues.', confirm: 'Supprimer', danger: true, run: () => void act(() => adminApi.deletePartner(pw, p.id), 'Campagne supprimée') })}>Supprimer</button>
                    </span>
                  </Td>
                </tr>
              );
            })}
          </Table>
        )}
      </Card>
    </div>
  );
}

function CommsSection({ pw, controls, busy, say, patch, reload }: Ctx) {
  const [banner, setBanner] = useState(controls.banner);
  const [urgent, setUrgent] = useState(controls.urgentMessage?.text ?? '');
  const [bc, setBc] = useState({ title: '', body: '', url: '/' });
  const [sending, setSending] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [confirmingUrgent, setConfirmingUrgent] = useState(false);
  const send = async () => {
    setSending(true);
    try {
      const r = await adminApi.broadcast(pw, bc);
      say(`Envoyée à ${r.recipients} compte(s) · boîte ${r.inbox} · push ${r.push}`);
      setBc({ title: '', body: '', url: '/' });
      void reload();
    } catch (e) {
      say(e instanceof Error ? e.message : 'Diffusion impossible', true);
    } finally {
      setSending(false);
      setConfirming(false);
    }
  };
  return (
    <div className="space-y-5">
      <Card title="Message urgent (plein écran)" className="border-2 border-blue-500/60" action={controls.urgentMessage ? <Pill tone="bad">Actif</Pill> : <Pill tone="soft">Aucun</Pill>}>
        <p className="mb-3 text-sm font-bold text-muted">S’affiche immédiatement en plein écran, fond bleu, chez tous les élèves connectés : à réserver aux informations qui ne doivent pas être manquées. L’élève doit cliquer sur « J’ai compris » pour le fermer.</p>
        <textarea className={FIELD} rows={3} maxLength={400} aria-label="Texte du message urgent" placeholder="Ex. : l’examen de demain est reporté à 14 h, salle B2" value={urgent} onChange={(e) => setUrgent(e.target.value)} />
        <div className="mt-3">
          {confirmingUrgent ? (
            <div className="flex flex-wrap items-center gap-2"><span className="text-sm font-extrabold">Afficher ce message à tous les élèves, dès maintenant ?</span>
              <button type="button" className={DANGER} disabled={busy} onClick={() => { void patch({ urgentMessage: urgent }, 'Message urgent diffusé'); setConfirmingUrgent(false); }}>Oui, diffuser</button>
              <button type="button" className="btn btn-soft" onClick={() => setConfirmingUrgent(false)}>Annuler</button></div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn bg-blue-600 text-white shadow-[0_4px_0_0_#1D4ED8] hover:brightness-105 active:shadow-none" disabled={busy || !urgent.trim()} onClick={() => setConfirmingUrgent(true)}>Diffuser</button>
              <button type="button" className="btn btn-soft" disabled={busy || !controls.urgentMessage} onClick={() => { setUrgent(''); void patch({ urgentMessage: null }, 'Message urgent retiré'); }}>Retirer</button>
            </div>
          )}
        </div>
      </Card>
      <div className="grid gap-5 lg:grid-cols-2">
      <Card title="Bannière globale" action={controls.banner ? <Pill tone="warn">Active</Pill> : <Pill tone="soft">Aucune</Pill>}>
        <p className="mb-3 text-sm font-bold text-muted">Affichée en haut de toute l’application, pour tous les élèves.</p>
        <textarea className={FIELD} rows={3} maxLength={200} aria-label="Texte de la bannière" placeholder="Ex. : maintenance prévue ce soir à 22 h" value={banner} onChange={(e) => setBanner(e.target.value)} />
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="btn btn-primary" disabled={busy || !banner.trim()} onClick={() => void patch({ banner }, 'Bannière publiée')}>Publier</button>
          <button type="button" className="btn btn-soft" disabled={busy || !controls.banner} onClick={() => { setBanner(''); void patch({ banner: '' }, 'Bannière retirée'); }}>Retirer</button>
        </div>
      </Card>
      <Card title="Diffusion à tous les comptes">
        <p className="mb-3 text-sm font-bold text-muted">Envoie une notification dans la boîte de réception et en push.</p>
        <div className="space-y-2.5">
          <input className={FIELD} maxLength={80} aria-label="Titre" placeholder="Titre" value={bc.title} onChange={(e) => setBc({ ...bc, title: e.target.value })} />
          <textarea className={FIELD} rows={3} maxLength={240} aria-label="Message" placeholder="Message" value={bc.body} onChange={(e) => setBc({ ...bc, body: e.target.value })} />
        </div>
        <div className="mt-3">
          {confirming ? (
            <div className="flex flex-wrap items-center gap-2"><span className="text-sm font-extrabold">Envoyer à tous les comptes ?</span>
              <button type="button" className={DANGER} disabled={sending} onClick={() => void send()}>Oui, envoyer</button>
              <button type="button" className="btn btn-soft" onClick={() => setConfirming(false)}>Annuler</button></div>
          ) : (
            <button type="button" className="btn btn-primary" disabled={sending || !bc.title.trim() || !bc.body.trim()} onClick={() => setConfirming(true)}>Envoyer</button>
          )}
        </div>
      </Card>
      </div>
    </div>
  );
}

function SystemSection({ stats, controls, busy, ask, patch }: Ctx) {
  const locked = controls.maintenance && !controls.signupsOpen;
  const flip = (key: 'maintenance' | 'readOnly', on: boolean, label: string, body: string) => (on
    ? void patch({ [key]: false }, `${label} levée`)
    : ask({ title: `Activer : ${label.toLowerCase()} ?`, body, confirm: 'Activer', danger: true, run: () => void patch({ [key]: true }, `${label} activée`) }));
  return (
    <div className="space-y-5">
      <Card title="Exploitation" action={locked ? <Pill tone="bad">Verrouillé</Pill> : <Pill tone={controls.maintenance || controls.readOnly ? 'warn' : 'good'}>{controls.maintenance ? 'Maintenance' : controls.readOnly ? 'Lecture seule' : 'Normal'}</Pill>}>
        <Setting title="Mode maintenance" text="L’API répond 503 sauf santé, état public et administration.">
          <Switch label="Mode maintenance" checked={controls.maintenance} disabled={busy} onChange={() => flip('maintenance', controls.maintenance, 'Maintenance', 'Les élèves ne pourront plus utiliser Akademia tant que la maintenance est active.')} />
        </Setting>
        <Setting title="Lecture seule" text="Les écritures sont refusées, la lecture et la connexion restent possibles.">
          <Switch label="Lecture seule" checked={controls.readOnly} disabled={busy} onChange={() => flip('readOnly', controls.readOnly, 'Lecture seule', 'La progression des élèves ne sera plus enregistrée tant que ce mode est actif.')} />
        </Setting>
        <Setting title="Verrouillage total" text="Maintenance + lecture seule + inscriptions fermées, en un clic.">
          <button type="button" className={locked ? 'btn btn-good' : DANGER} disabled={busy}
            onClick={() => locked
              ? void patch({ maintenance: false, readOnly: false, signupsOpen: true }, 'Verrouillage levé')
              : ask({ title: 'Verrouiller toute la plateforme ?', body: 'L’API sera fermée et les inscriptions aussi. Tu pourras lever le verrouillage ici.', confirm: 'Verrouiller', danger: true, run: () => void patch({ maintenance: true, readOnly: true, signupsOpen: false }, 'Verrouillage total activé') })}>
            {locked ? 'Lever le verrouillage' : 'Verrouiller'}
          </button>
        </Setting>
        <p className="mt-3 text-xs font-bold text-muted">Sans disque persistant, ces états reviennent à normal au redémarrage du serveur.</p>
      </Card>
      <Card title="Serveur">
        <Table head={['Information', 'Valeur']}>
          <tr><Td>Disponibilité</Td><Td>{stats.uptimeFormatted}</Td></tr>
          <tr><Td>Mémoire du processus</Td><Td>{stats.system.processMemory.rss}</Td></tr>
          <tr><Td>Mémoire libre</Td><Td>{stats.system.freeMemory} / {stats.system.totalMemory}</Td></tr>
          <tr><Td>Version de Node</Td><Td>{stats.system.nodeVersion}</Td></tr>
          <tr><Td>Persistance</Td><Td><Pill tone={stats.persistence.isSupabase ? 'good' : 'warn'}>{stats.persistence.type}</Pill></Td></tr>
          <tr><Td>Santé globale</Td><Td>{stats.summary.overallHealth}</Td></tr>
        </Table>
      </Card>
    </div>
  );
}

function AuditSection({ audit }: Ctx) {
  return (
    <Card title="Journal d’audit">
      {audit.length ? <Table head={['Date', 'Action']}>{audit.map((a, i) => <tr key={`${a.at}-${i}`}><Td>{dateTime(a.at)}</Td><Td>{a.detail}</Td></tr>)}</Table> : <p className="text-sm font-bold text-muted">Aucune action enregistrée pour l’instant.</p>}
    </Card>
  );
}

export default function AdminCenterPage() {
  const [pw, setPw] = useState(readPassword);
  const [draft, setDraft] = useState('');
  const [totpDraft, setTotpDraft] = useState('');
  const [totpRequired, setTotpRequired] = useState<boolean | null>(null);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [controls, setControls] = useState<Controls | null>(null);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [section, setSection] = useState<Section>('overview');
  const [activityFocus, setActivityFocus] = useState<{ id: string; username: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ text: string; err?: boolean } | null>(null);
  const [asking, setAsking] = useState<Ask | null>(null);
  const [ideas, setIdeas] = useState(0);

  const say = useCallback<Say>((text, err = false) => {
    setToast({ text, err });
    window.setTimeout(() => setToast((t) => (t && t.text === text ? null : t)), 4500);
  }, []);
  const logout = useCallback((message?: string) => {
    if (pw) void adminApi.logout(pw);
    try { sessionStorage.removeItem(KEY); sessionStorage.removeItem(LEGACY_KEY); } catch { /* ignore */ }
    setPw(''); setTotpDraft(''); setStats(null); setControls(null);
    if (message) say(message, true);
  }, [pw, say]);
  useEffect(() => {
    adminApi.authStatus().then((s) => setTotpRequired(s.totpRequired)).catch(() => {});
  }, [pw]);
  const load = useCallback(async () => {
    if (!pw) return;
    try {
      const [s, c] = await Promise.all([adminApi.stats(pw), adminApi.controls(pw)]);
      setStats(s); setControls(c.controls); setAudit(c.audit);
      void adminApi.feedbackSummary(pw).then((r) => setIdeas(r.counts.new)).catch(() => { /* le compteur reviendra au prochain passage */ });
    } catch (e) {
      if (e instanceof AdminAuthError) logout(e.message);
      else say(e instanceof Error ? e.message : 'Chargement impossible', true);
    }
  }, [pw, logout, say]);
  useEffect(() => {
    if (!pw) return undefined;
    void load();
    const id = window.setInterval(() => { if (!document.hidden) void load(); }, POLL_MS);
    return () => window.clearInterval(id);
  }, [pw, load]);

  const patch = useCallback(async (change: ControlsPatch, okText: string) => {
    setBusy(true);
    try {
      const r = await adminApi.patchControls(pw, change);
      setControls(r.controls); setAudit(r.audit);
      say(okText);
    } catch (e) {
      if (e instanceof AdminAuthError) logout(e.message);
      else say(e instanceof Error ? e.message : 'Action refusée', true);
    } finally {
      setBusy(false);
    }
  }, [pw, logout, say]);

  const onLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    setBusy(true);
    try {
      const session = await adminApi.login(draft, totpDraft.trim());
      try { sessionStorage.setItem(KEY, session.token); } catch { /* ignore */ }
      setTotpRequired(session.totpRequired);
      setPw(session.token); setDraft(''); setTotpDraft(''); setToast(null);
    } catch (err) {
      if (err instanceof AdminAuthError && err.totpRequired) setTotpRequired(true);
      say(err instanceof Error ? err.message : 'Connexion impossible', true);
    } finally {
      setBusy(false);
    }
  };

  const toastEl = toast && (
    <div role="status" className={`fixed left-1/2 top-4 z-[70] max-w-[90vw] -translate-x-1/2 rounded-full border-2 bg-card px-5 py-2.5 text-sm font-extrabold shadow-pop ${toast.err ? 'border-bad text-bad' : 'border-line'}`}>{toast.text}</div>
  );

  if (!pw) {
    return (
      <div className="grid min-h-dvh place-items-center bg-bg p-4 font-sans text-ink">
        <form onSubmit={onLogin} className="card w-full max-w-sm p-7 text-center shadow-pop">
          <div className="grid place-items-center"><Mascot mood="thinking" size={110} /></div>
          <h1 className="h-display mt-1 text-2xl">Centre de contrôle</h1>
          <p className="mb-4 mt-1 text-sm font-bold text-muted">
            {totpRequired ? 'Double authentification requise (mot de passe + code 2FA).' : 'Accès réservé à l’administrateur d’Akademia.'}
          </p>
          <input className={FIELD} type="password" autoComplete="current-password" aria-label="Mot de passe administrateur" placeholder="Mot de passe administrateur" value={draft} onChange={(e) => setDraft(e.target.value)} />
          {totpRequired !== false && (
            <input
              className={`${FIELD} mt-3 text-center tracking-[0.25em]`}
              type="text"
              inputMode="numeric"
              pattern="[0-9\s]*"
              maxLength={8}
              autoComplete="one-time-code"
              aria-label="Code 2FA à 6 chiffres"
              placeholder={totpRequired ? 'Code 2FA (6 chiffres)' : 'Code 2FA (si activé)'}
              value={totpDraft}
              onChange={(e) => setTotpDraft(e.target.value.replace(/[^\d\s]/g, ''))}
            />
          )}
          <button type="submit" className="btn btn-primary btn-lg mt-4 w-full" disabled={busy || !draft || (totpRequired === true && totpDraft.replace(/\s+/g, '').length !== 6)}>Entrer</button>
        </form>
        {toastEl}
      </div>
    );
  }

  const ctx = stats && controls ? ({ activityFocus, openActivity: (u: { id: string; username: string }) => { setActivityFocus(u); setSection('audience'); }, pw, stats, controls, audit, busy, say, ask: setAsking, patch, reload: load, onIdeas: setIdeas } satisfies Ctx) : null;
  const locked = Boolean(controls?.maintenance && !controls.signupsOpen);
  const chip = !controls ? { t: 'Chargement…', c: 'bg-soft text-ink' } : locked ? { t: 'Verrouillé', c: 'bg-bad/15 text-bad' } : controls.maintenance ? { t: 'Maintenance', c: 'bg-accent/25 text-ink' } : controls.readOnly ? { t: 'Lecture seule', c: 'bg-accent/25 text-ink' } : { t: 'Opérationnel', c: 'bg-good/15 text-good' };

  return (
    <div className="min-h-dvh bg-bg font-sans text-ink lg:grid lg:grid-cols-[250px_1fr]">
      <aside className="border-line bg-card lg:sticky lg:top-0 lg:h-dvh lg:border-r">
        <div className="flex items-center gap-2.5 px-5 py-4"><Mascot mood={locked ? 'surprised' : 'happy'} size={44} /><div><div className="h-display text-xl leading-none">Akademia</div><div className="text-xs font-bold text-muted">Centre de contrôle</div></div></div>
        <nav aria-label="Sections" className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible lg:pb-0">
          {NAV.map((n) => (
            <button key={n.id} type="button" aria-current={section === n.id ? 'page' : undefined} onClick={() => setSection(n.id)}
              className={`flex items-center justify-between gap-2 whitespace-nowrap rounded-2xl px-4 py-2.5 text-left text-sm font-extrabold transition-colors ${section === n.id ? 'bg-brand text-white' : 'text-muted hover:bg-soft hover:text-ink'}`}>{n.label}{n.id === 'feedback' && ideas > 0 && <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-extrabold text-ink" aria-label={`${ideas} nouvelle${ideas > 1 ? 's' : ''}`}>{ideas}</span>}</button>
          ))}
        </nav>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex flex-wrap items-center gap-2 border-b border-line bg-bg/90 px-4 py-3 backdrop-blur lg:px-8">
          <h1 className="h-display text-2xl">{NAV.find((n) => n.id === section)?.label}</h1>
          <div className="flex-1" />
          <span className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold ${chip.c}`}>{chip.t}</span>
          <button type="button" className="btn btn-soft !px-4 !py-2 text-xs" onClick={() => void load()}>Actualiser</button>
          <button type="button" className="btn btn-ghost !px-4 !py-2 text-xs" onClick={() => logout()}>Déconnexion</button>
        </header>
        <main className="p-4 lg:p-8">
          {totpRequired === false && (
            <div className="mb-5 rounded-2xl border-2 border-accent/60 bg-accent/15 px-4 py-3 text-sm font-bold text-ink">
              Double authentification inactive : définis <code className="font-mono">ADMIN_TOTP_SECRET</code> sur le serveur (Render) pour exiger un code 2FA à 6 chiffres à chaque connexion sur <code className="font-mono">/centre</code>.
            </div>
          )}
          {!ctx ? <p className="text-sm font-bold text-muted" role="status">Chargement des données…</p>
            : section === 'overview' ? <Overview {...ctx} setSection={setSection} />
            : section === 'users' ? <UsersSection {...ctx} />
            : section === 'content' ? <ContentSection {...ctx} />
            : section === 'xp' ? <XpSection {...ctx} />
            : section === 'audience' ? <AudienceSection {...ctx} />
            : section === 'feedback' ? <FeedbackSection {...ctx} />
            : section === 'partners' ? <PartnersSection {...ctx} />
            : section === 'comms' ? <CommsSection key={`${ctx.controls.banner}|${ctx.controls.urgentMessage?.id ?? ''}`} {...ctx} />
            : section === 'system' ? <SystemSection {...ctx} />
            : <AuditSection {...ctx} />}
        </main>
      </div>
      {asking && <AskDialog ask={asking} onClose={() => setAsking(null)} />}
      {toastEl}
    </div>
  );
}
