import { FormEvent, ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { Mascot } from '@/components/Mascot';
import { AdminAuthError, AdminStats, AdminUser, AdminUserDetail, AuditEntry, Controls, ControlsPatch, adminApi } from '@/lib/adminApi';

const KEY = 'akademia:admin-pw';
const POLL_MS = 20_000;
const nf = new Intl.NumberFormat('fr-FR');
const hhmm = (iso: string) => new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
const dateTime = (iso: string) => new Date(iso).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const DANGER = 'btn bg-bad text-white shadow-[0_4px_0_0_#B91C1C] hover:brightness-105 active:shadow-none';
const FIELD = 'w-full rounded-2xl border-2 border-line bg-soft/50 px-3.5 py-2 text-sm font-bold text-ink outline-none focus:border-brand';
type Section = 'overview' | 'users' | 'content' | 'xp' | 'comms' | 'system' | 'audit';
const NAV: { id: Section; label: string }[] = [
  { id: 'overview', label: 'Vue d’ensemble' },
  { id: 'users', label: 'Comptes' },
  { id: 'content', label: 'Contenu' },
  { id: 'xp', label: 'XP & classement' },
  { id: 'comms', label: 'Communication' },
  { id: 'system', label: 'Système' },
  { id: 'audit', label: 'Journal' },
];
type Say = (text: string, err?: boolean) => void;
type Ask = { title: string; body: string; confirm: string; danger?: boolean; run: () => void };
type Ctx = { pw: string; stats: AdminStats; controls: Controls; audit: AuditEntry[]; busy: boolean; say: Say; ask: (a: Ask) => void; patch: (c: ControlsPatch, ok: string) => Promise<void>; reload: () => Promise<void> };

function readPassword(): string {
  try { return sessionStorage.getItem(KEY) || ''; } catch { return ''; }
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

function UsersSection({ pw, controls, busy, say, ask, patch, reload }: Ctx) {
  const [q, setQ] = useState('');
  const [list, setList] = useState<AdminUser[]>([]);
  const [problem, setProblem] = useState('');
  const [sel, setSel] = useState<AdminUserDetail | null>(null);
  const [days, setDays] = useState<'1' | '7' | '30' | 'permanent'>('7');
  const [amount, setAmount] = useState(100);
  const [working, setWorking] = useState(false);

  const search = useCallback(async () => {
    try { setList((await adminApi.users(pw, q)).users); setProblem(''); } catch (e) { setProblem(e instanceof Error ? e.message : 'Recherche impossible'); }
  }, [pw, q]);
  useEffect(() => {
    const t = window.setTimeout(() => void search(), 300);
    return () => window.clearTimeout(t);
  }, [search]);

  const open = async (id: string) => {
    try { setSel(await adminApi.user(pw, id)); } catch (e) { say(e instanceof Error ? e.message : 'Fiche introuvable', true); }
  };
  const run = async (job: () => Promise<unknown>, ok: string) => {
    setWorking(true);
    try {
      await job();
      say(ok);
      if (sel) setSel(await adminApi.user(pw, sel.id));
      void search();
      void reload();
    } catch (e) {
      say(e instanceof Error ? e.message : 'Action refusée', true);
    } finally {
      setWorking(false);
    }
  };
  const duration = days === 'permanent' ? 'définitivement' : `pour ${days} jour(s)`;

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
      <div className="grid gap-5 lg:grid-cols-3">
        <Card title="Comptes" className="lg:col-span-2" action={<input className={`${FIELD} !w-56`} aria-label="Rechercher un compte" placeholder="Pseudo ou e-mail" value={q} onChange={(e) => setQ(e.target.value)} />}>
          {problem ? <p className="text-sm font-bold text-muted">{problem}</p> : (
            <Table head={['Compte', 'Niveau', 'XP', 'Série', 'Statut']}>
              {list.map((u) => (
                <tr key={u.id} className={sel?.id === u.id ? 'bg-soft/60' : ''}>
                  <Td><button type="button" className="text-left font-extrabold text-brand hover:underline" onClick={() => void open(u.id)}>{u.username}</button><div className="text-xs font-bold text-muted">{u.email || '—'}</div></Td>
                  <Td>{u.level}</Td><Td>{nf.format(u.xp)}</Td><Td>{u.streak}</Td>
                  <Td>{u.suspended ? <Pill tone="bad">Suspendu</Pill> : <Pill tone="good">Actif</Pill>}</Td>
                </tr>
              ))}
              {!list.length && <tr><Td>Aucun compte trouvé.</Td><Td>{''}</Td><Td>{''}</Td><Td>{''}</Td><Td>{''}</Td></tr>}
            </Table>
          )}
        </Card>
        <Card title={sel ? sel.username : 'Fiche élève'}>
          {!sel ? <p className="text-sm font-bold text-muted">Choisis un compte dans la liste pour voir sa fiche et agir dessus.</p> : (
            <div className="space-y-4">
              <dl className="space-y-1.5 text-sm font-bold">
                {([['E-mail', sel.email || '—'], ['XP · niveau', `${nf.format(sel.xp)} · ${sel.level}`], ['Série · record', `${sel.streak} · ${sel.bestStreak}`], ['Badges', String(sel.badges)], ['Chapitres lus', String(sel.chaptersRead)], ['Dernière activité', sel.lastActive || '—']] as const).map(([k, v]) => <div key={k} className="flex justify-between gap-3"><dt className="text-muted">{k}</dt><dd className="text-right">{v}</dd></div>)}
              </dl>
              {sel.suspended ? (
                <button type="button" className="btn btn-good w-full" disabled={working} onClick={() => ask({ title: 'Réactiver ce compte ?', body: `${sel.username} pourra de nouveau se connecter.`, confirm: 'Réactiver', run: () => void run(() => adminApi.suspend(pw, sel.id, 0), 'Compte réactivé') })}>Réactiver le compte</button>
              ) : (
                <div className="flex gap-2">
                  <select className={`${FIELD} !w-32`} aria-label="Durée de suspension" value={days} onChange={(e) => setDays(e.target.value as typeof days)}>
                    <option value="1">1 jour</option><option value="7">7 jours</option><option value="30">30 jours</option><option value="permanent">Définitive</option>
                  </select>
                  <button type="button" className={`${DANGER} flex-1`} disabled={working} onClick={() => ask({ title: 'Suspendre ce compte ?', body: `${sel.username} ne pourra plus se connecter ${duration}. Sa session actuelle expire d’elle-même.`, confirm: 'Suspendre', danger: true, run: () => void run(() => adminApi.suspend(pw, sel.id, days === 'permanent' ? 'permanent' : (Number(days) as 1 | 7 | 30)), 'Compte suspendu') })}>Suspendre</button>
                </div>
              )}
              <div className="flex gap-2">
                <input className={`${FIELD} !w-28`} type="number" min={1} max={10000} aria-label="XP à offrir" value={amount} onChange={(e) => setAmount(Math.max(1, Math.min(10000, Number(e.target.value) || 1)))} />
                <button type="button" className="btn btn-primary flex-1" disabled={working} onClick={() => ask({ title: `Offrir ${amount} XP ?`, body: `${sel.username} recevra ${amount} XP. Cette XP ne peut pas être retirée ensuite.`, confirm: 'Offrir', run: () => void run(() => adminApi.grantXp(pw, sel.id, amount), `${amount} XP offerts`) })}>Offrir {amount} XP</button>
              </div>
              <p className="text-xs font-bold text-muted">Fiche en lecture seule : l’administrateur ne se connecte jamais à la place d’un élève.</p>
            </div>
          )}
        </Card>
      </div>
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
          <Setting title="Geler le classement" text="Chaque classement reste figé tel qu’à sa première lecture, jusqu’au dégel.">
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

function CommsSection({ pw, controls, busy, say, patch, reload }: Ctx) {
  const [banner, setBanner] = useState(controls.banner);
  const [bc, setBc] = useState({ title: '', body: '', url: '/' });
  const [sending, setSending] = useState(false);
  const [confirming, setConfirming] = useState(false);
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
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [controls, setControls] = useState<Controls | null>(null);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [section, setSection] = useState<Section>('overview');
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ text: string; err?: boolean } | null>(null);
  const [asking, setAsking] = useState<Ask | null>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  const say = useCallback<Say>((text, err = false) => {
    setToast({ text, err });
    window.setTimeout(() => setToast((t) => (t && t.text === text ? null : t)), 4500);
  }, []);
  const logout = useCallback((message?: string) => {
    try { sessionStorage.removeItem(KEY); } catch { /* ignore */ }
    setPw(''); setStats(null); setControls(null);
    if (message) say(message, true);
  }, [say]);
  const load = useCallback(async () => {
    if (!pw) return;
    try {
      const [s, c] = await Promise.all([adminApi.stats(pw), adminApi.controls(pw)]);
      setStats(s); setControls(c.controls); setAudit(c.audit);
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
  useEffect(() => { if (asking) cancelRef.current?.focus(); }, [asking]);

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
      await adminApi.stats(draft);
      try { sessionStorage.setItem(KEY, draft); } catch { /* ignore */ }
      setPw(draft); setDraft(''); setToast(null);
    } catch (err) {
      say(err instanceof AdminAuthError ? 'Mot de passe incorrect.' : err instanceof Error ? err.message : 'Connexion impossible', true);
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
          <p className="mb-4 mt-1 text-sm font-bold text-muted">Accès réservé à l’administrateur d’Akademia.</p>
          <input className={FIELD} type="password" autoComplete="current-password" aria-label="Mot de passe administrateur" placeholder="Mot de passe administrateur" value={draft} onChange={(e) => setDraft(e.target.value)} />
          <button type="submit" className="btn btn-primary btn-lg mt-4 w-full" disabled={busy || !draft}>Entrer</button>
        </form>
        {toastEl}
      </div>
    );
  }

  const ctx = stats && controls ? ({ pw, stats, controls, audit, busy, say, ask: setAsking, patch, reload: load } satisfies Ctx) : null;
  const locked = Boolean(controls?.maintenance && !controls.signupsOpen);
  const chip = !controls ? { t: 'Chargement…', c: 'bg-soft text-ink' } : locked ? { t: 'Verrouillé', c: 'bg-bad/15 text-bad' } : controls.maintenance ? { t: 'Maintenance', c: 'bg-accent/25 text-ink' } : controls.readOnly ? { t: 'Lecture seule', c: 'bg-accent/25 text-ink' } : { t: 'Opérationnel', c: 'bg-good/15 text-good' };

  return (
    <div className="min-h-dvh bg-bg font-sans text-ink lg:grid lg:grid-cols-[250px_1fr]">
      <aside className="border-line bg-card lg:sticky lg:top-0 lg:h-dvh lg:border-r">
        <div className="flex items-center gap-2.5 px-5 py-4"><Mascot mood={locked ? 'surprised' : 'happy'} size={44} /><div><div className="h-display text-xl leading-none">Akademia</div><div className="text-xs font-bold text-muted">Centre de contrôle</div></div></div>
        <nav aria-label="Sections" className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible lg:pb-0">
          {NAV.map((n) => (
            <button key={n.id} type="button" aria-current={section === n.id ? 'page' : undefined} onClick={() => setSection(n.id)}
              className={`whitespace-nowrap rounded-2xl px-4 py-2.5 text-left text-sm font-extrabold transition-colors ${section === n.id ? 'bg-brand text-white' : 'text-muted hover:bg-soft hover:text-ink'}`}>{n.label}</button>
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
          {!ctx ? <p className="text-sm font-bold text-muted" role="status">Chargement des données…</p>
            : section === 'overview' ? <Overview {...ctx} setSection={setSection} />
            : section === 'users' ? <UsersSection {...ctx} />
            : section === 'content' ? <ContentSection {...ctx} />
            : section === 'xp' ? <XpSection {...ctx} />
            : section === 'comms' ? <CommsSection key={ctx.controls.banner} {...ctx} />
            : section === 'system' ? <SystemSection {...ctx} />
            : <AuditSection {...ctx} />}
        </main>
      </div>
      {asking && (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-slate-900/55 p-4 backdrop-blur-sm" onClick={() => setAsking(null)}>
          <div role="dialog" aria-modal="true" aria-labelledby="ask-title" className="card w-full max-w-md p-6 shadow-pop" onClick={(e) => e.stopPropagation()}>
            <h2 id="ask-title" className="h-display text-xl">{asking.title}</h2>
            <p className="mt-2 text-sm font-bold text-muted">{asking.body}</p>
            <div className="mt-5 flex justify-end gap-2">
              <button ref={cancelRef} type="button" className="btn btn-soft" onClick={() => setAsking(null)}>Annuler</button>
              <button type="button" className={asking.danger ? DANGER : 'btn btn-primary'} onClick={() => { const run = asking.run; setAsking(null); run(); }}>{asking.confirm}</button>
            </div>
          </div>
        </div>
      )}
      {toastEl}
    </div>
  );
}
