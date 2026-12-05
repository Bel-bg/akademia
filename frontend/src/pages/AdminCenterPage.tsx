import { FormEvent, ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import OrbitHub, { HubMode, HubNode } from '@/components/admin/OrbitHub';
import { Mascot, MascotMood } from '@/components/Mascot';
import { AdminAuthError, AdminStats, AdminUser, AdminUserDetail, AuditEntry, Controls, ControlsPatch, adminApi } from '@/lib/adminApi';
import './adminCenter.css';

const KEY = 'akademia:admin-pw';
const POLL_MS = 20_000;
// Les six teintes viennent des thèmes Akademia : Ciel, Émeraude, Ambre, Rose, Violet, Corail.
const MODULES: HubNode[] = [
  { id: 'users', label: 'Comptes', color: '#1D6FFF' },
  { id: 'content', label: 'Contenu', color: '#0D945C' },
  { id: 'xp', label: 'XP & classement', color: '#FFB020' },
  { id: 'comms', label: 'Communication', color: '#DB2777' },
  { id: 'sys', label: 'Système', color: '#7C3AED' },
  { id: 'audit', label: 'Journal', color: '#FF574A' },
];
type CardDef = { accent: string; wide?: boolean; front: ReactNode; back: ReactNode };
type CardMap = Record<string, CardDef[]>;
type Say = (text: string, err?: boolean) => void;
const nf = new Intl.NumberFormat('fr-FR');
const hhmm = (iso: string) => new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

function readPassword(): string {
  try { return sessionStorage.getItem(KEY) || ''; } catch { return ''; }
}

// Bouton à double clic : le premier clic demande confirmation (2,5 s), le second exécute.
function ConfirmButton({ label, danger, disabled, className = '', onConfirm }: { label: string; danger?: boolean; disabled?: boolean; className?: string; onConfirm: () => void }) {
  const [armed, setArmed] = useState(false);
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const tone = danger ? 'ac-danger' : armed ? 'btn-primary' : 'btn-soft';
  return (
    <button
      type="button"
      className={`btn ${tone} ac-act ${className}`}
      disabled={disabled}
      onClick={() => {
        if (!armed) {
          setArmed(true);
          timer.current = window.setTimeout(() => setArmed(false), 2500);
          return;
        }
        window.clearTimeout(timer.current);
        setArmed(false);
        onConfirm();
      }}
    >
      {armed ? 'Confirmer ?' : label}
    </button>
  );
}

function FlipCard({ accent, wide, index, front, back }: CardDef & { index: number }) {
  const [flip, setFlip] = useState(false);
  return (
    <div className={`ac-cw${wide ? ' wide' : ''}`} style={{ ['--a' as string]: accent, animationDelay: `${index * 70}ms` }}>
      <div className={`ac-in${flip ? ' flip' : ''}`}>
        <button type="button" className="ac-f" onClick={() => setFlip(true)} aria-label="Retourner la carte pour voir les détails et contrôles">
          {front}
          <span className="ac-hint">↻ Retourner</span>
        </button>
        <div className="ac-b">
          <div className="ac-bh"><span className="ac-h">Détails & contrôles</span><button type="button" className="ac-back" onClick={() => setFlip(false)}>↻ Retour</button></div>
          {back}
        </div>
      </div>
    </div>
  );
}

const Front = ({ title, big, sub }: { title: string; big: string; sub: string }) => (
  <><span className="ac-h">{title}</span><div className="ac-big">{big}</div><div className="ac-sub">{sub}</div></>
);
const Row = ({ k, v, cls }: { k: string; v: ReactNode; cls?: string }) => (
  <div className="ac-row"><span>{k}</span><small className={cls}>{v}</small></div>
);

// Gestion des comptes : recherche, fiche en lecture seule, suspension, octroi d'XP.
function AccountsPanel({ pw, say, onChanged }: { pw: string; say: Say; onChanged: () => void }) {
  const [q, setQ] = useState('');
  const [list, setList] = useState<AdminUser[]>([]);
  const [problem, setProblem] = useState('');
  const [sel, setSel] = useState<AdminUserDetail | null>(null);
  const [days, setDays] = useState<'1' | '7' | '30' | 'permanent'>('7');
  const [amount, setAmount] = useState(100);
  const [busy, setBusy] = useState(false);

  const search = useCallback(async () => {
    try {
      const r = await adminApi.users(pw, q);
      setList(r.users);
      setProblem('');
    } catch (e) {
      setProblem(e instanceof Error ? e.message : 'Recherche impossible');
    }
  }, [pw, q]);
  useEffect(() => {
    const t = window.setTimeout(() => void search(), 300);
    return () => window.clearTimeout(t);
  }, [search]);

  const open = async (id: string) => {
    try { setSel(await adminApi.user(pw, id)); } catch (e) { say(e instanceof Error ? e.message : 'Fiche introuvable', true); }
  };
  const run = async (job: () => Promise<unknown>, ok: string) => {
    setBusy(true);
    try {
      await job();
      say(ok);
      if (sel) setSel(await adminApi.user(pw, sel.id));
      void search();
      onChanged();
    } catch (e) {
      say(e instanceof Error ? e.message : 'Action refusée', true);
    } finally {
      setBusy(false);
    }
  };

  if (sel) {
    return (
      <>
        <button type="button" className="ac-back" onClick={() => setSel(null)}>← Tous les comptes</button>
        <Row k={sel.username} v={sel.suspended ? 'suspendu' : 'actif'} cls={sel.suspended ? 'ac-bad' : 'ac-good'} />
        <Row k="XP · niveau" v={`${nf.format(sel.xp)} · ${sel.level}`} />
        <Row k="Série · record" v={`${sel.streak} · ${sel.bestStreak}`} />
        <Row k="Badges · chapitres lus" v={`${sel.badges} · ${sel.chaptersRead}`} />
        <Row k="Dernière activité" v={sel.lastActive || '—'} />
        {sel.suspended ? (
          <ConfirmButton label={`Réactiver le compte${sel.bannedUntil ? ` (suspendu jusqu’au ${new Date(sel.bannedUntil).toLocaleDateString('fr-FR')})` : ''}`} disabled={busy} onConfirm={() => void run(() => adminApi.suspend(pw, sel.id, 0), 'Compte réactivé')} />
        ) : (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <select className="ac-in-field" aria-label="Durée de suspension" value={days} onChange={(e) => setDays(e.target.value as typeof days)} style={{ width: 120 }}>
              <option value="1">1 jour</option><option value="7">7 jours</option><option value="30">30 jours</option><option value="permanent">Définitive</option>
            </select>
            <ConfirmButton danger label="Suspendre" disabled={busy} onConfirm={() => void run(() => adminApi.suspend(pw, sel.id, days === 'permanent' ? 'permanent' : (Number(days) as 1 | 7 | 30)), 'Compte suspendu')} />
          </div>
        )}
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <input className="ac-in-field" type="number" min={1} max={10000} aria-label="XP à offrir" value={amount} onChange={(e) => setAmount(Math.max(1, Math.min(10000, Number(e.target.value) || 1)))} style={{ width: 90 }} />
          <ConfirmButton label={`Offrir ${amount} XP`} disabled={busy} onConfirm={() => void run(() => adminApi.grantXp(pw, sel.id, amount), `${amount} XP offerts`)} />
        </div>
        <p className="ac-note">La fiche est en lecture seule : aucune connexion à la place de l’élève. Les sessions déjà ouvertes d’un compte suspendu expirent d’elles-mêmes.</p>
      </>
    );
  }
  return (
    <>
      <input className="ac-in-field" aria-label="Rechercher un compte" placeholder="Pseudo ou e-mail" value={q} onChange={(e) => setQ(e.target.value)} />
      {problem && <p className="ac-note">{problem}</p>}
      {list.map((u) => (
        <button type="button" className="ac-pick" key={u.id} data-susp={u.suspended ? '1' : '0'} onClick={() => void open(u.id)}>
          <span>{u.username}{u.suspended ? ' · suspendu' : ''}</span><small>niv. {u.level} · {nf.format(u.xp)} XP</small>
        </button>
      ))}
      {!problem && !list.length && <p className="ac-note">Aucun compte trouvé.</p>}
    </>
  );
}

// Événement XP : multiplicateur temporaire (toujours borné dans le temps côté serveur).
function BoostPanel({ controls, busy, onApply }: { controls: Controls; busy: boolean; onApply: (patch: ControlsPatch, ok: string) => void }) {
  const [mult, setMult] = useState(2);
  const [minutes, setMinutes] = useState(120);
  const active = controls.xpMultiplier > 1;
  return (
    <>
      <label className="ac-row" style={{ display: 'block' }}>Multiplicateur : ×{mult}
        <input type="range" min={1.5} max={5} step={0.5} value={mult} onChange={(e) => setMult(Number(e.target.value))} />
      </label>
      <label className="ac-row" style={{ display: 'block' }}>Durée : {minutes >= 60 ? `${Math.floor(minutes / 60)} h ${minutes % 60 ? `${minutes % 60} min` : ''}` : `${minutes} min`}
        <input type="range" min={15} max={1440} step={15} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} />
      </label>
      <ConfirmButton label={active ? `Remplacer par ×${mult}` : `Lancer l’événement ×${mult}`} disabled={busy} onConfirm={() => onApply({ xpMultiplier: mult, xpBoostMinutes: minutes }, `Événement XP ×${mult} lancé`)} />
      {active && <ConfirmButton danger label="Arrêter l’événement maintenant" disabled={busy} onConfirm={() => onApply({ xpMultiplier: 1 }, 'Événement XP arrêté')} />}
    </>
  );
}

export default function AdminCenterPage() {
  const [pw, setPw] = useState(readPassword);
  const [draft, setDraft] = useState('');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [controls, setControls] = useState<Controls | null>(null);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ text: string; err?: boolean } | null>(null);
  const [banner, setBanner] = useState('');
  const [bc, setBc] = useState({ title: '', body: '', url: '/' });

  const say = useCallback<Say>((text, err = false) => {
    setToast({ text, err });
    window.setTimeout(() => setToast((t) => (t && t.text === text ? null : t)), 4500);
  }, []);

  const logout = useCallback((message?: string) => {
    try { sessionStorage.removeItem(KEY); } catch { /* ignore */ }
    setPw('');
    setStats(null);
    setControls(null);
    if (message) say(message, true);
  }, [say]);

  const load = useCallback(async () => {
    if (!pw) return;
    try {
      const [s, c] = await Promise.all([adminApi.stats(pw), adminApi.controls(pw)]);
      setStats(s);
      setControls(c.controls);
      setAudit(c.audit);
      setBanner((b) => b || c.controls.banner);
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
      setControls(r.controls);
      setAudit(r.audit);
      say(okText);
    } catch (e) {
      if (e instanceof AdminAuthError) logout(e.message);
      else say(e instanceof Error ? e.message : 'Action refusée', true);
    } finally {
      setBusy(false);
    }
  }, [pw, logout, say]);

  const sendBroadcast = async () => {
    setBusy(true);
    try {
      const r = await adminApi.broadcast(pw, bc);
      say(`Envoyée à ${r.recipients} compte(s) · boîte ${r.inbox} · push ${r.push}`);
      setBc({ title: '', body: '', url: '/' });
      void load();
    } catch (e) {
      say(e instanceof Error ? e.message : 'Diffusion impossible', true);
    } finally {
      setBusy(false);
    }
  };

  const onLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    setBusy(true);
    try {
      await adminApi.stats(draft);
      try { sessionStorage.setItem(KEY, draft); } catch { /* ignore */ }
      setPw(draft);
      setDraft('');
    } catch (err) {
      say(err instanceof AdminAuthError ? 'Mot de passe incorrect.' : err instanceof Error ? err.message : 'Connexion impossible', true);
    } finally {
      setBusy(false);
    }
  };

  const locked = Boolean(controls?.maintenance && !controls.signupsOpen);
  const mode: HubMode = locked ? 'lock' : controls?.maintenance ? 'maintenance' : controls?.readOnly ? 'readonly' : 'ok';
  const chip = locked ? 'VERROUILLÉ' : mode === 'maintenance' ? 'MAINTENANCE' : mode === 'readonly' ? 'LECTURE SEULE' : controls ? 'OPÉRATIONNEL' : 'HORS LIGNE';
  const mood: MascotMood = !pw ? 'thinking' : mode === 'ok' ? 'happy' : mode === 'lock' ? 'surprised' : 'sleepy';

  const cards = useMemo<CardMap>(() => {
    if (!stats || !controls) return {} as CardMap;
    const u = stats.users;
    const healthy = stats.modules.filter((m) => m.integrity.valid).length;
    const col = (id: string) => MODULES.find((m) => m.id === id)!.color;
    const toggle = (label: string, on: boolean, key: 'maintenance' | 'readOnly' | 'signupsOpen' | 'leaderboardFrozen', onText: string, offText: string, danger: boolean) => (
      <ConfirmButton
        label={`${on ? 'Désactiver' : 'Activer'} : ${label}`}
        danger={danger && !on}
        disabled={busy}
        onConfirm={() => void patch({ [key]: !on } as ControlsPatch, on ? offText : onText)}
      />
    );
    const top = stats.leaderboard[0];
    return {
      users: [{
        accent: col('users'),
        wide: true,
        front: <Front title="Comptes" big={nf.format(u.totalUsers)} sub={`${u.activeStreaks} séries actives · ${u.dailyGoalMetToday} objectifs atteints aujourd’hui · inscriptions ${controls.signupsOpen ? 'ouvertes' : 'fermées'}`} />,
        back: <>
          <AccountsPanel pw={pw} say={say} onChanged={() => void load()} />
          <div style={{ marginTop: 10 }}>{toggle('inscriptions fermées', !controls.signupsOpen, 'signupsOpen', 'Inscriptions fermées', 'Inscriptions rouvertes', true)}</div>
        </>,
      }],
      content: [
        {
          accent: col('content'),
          front: <Front title="Volume de contenu" big={`${nf.format(stats.summary.totalChapters)} chapitres`} sub={`${nf.format(stats.summary.totalQuizQuestions)} questions · ${nf.format(stats.summary.totalFlashcards)} cartes · ${nf.format(stats.summary.totalExams)} épreuves`} />,
          back: <><Row k="Modules" v={stats.summary.totalModules} /><Row k="Chapitres" v={nf.format(stats.summary.totalChapters)} /><Row k="Questions de QCM" v={nf.format(stats.summary.totalQuizQuestions)} /><Row k="Cartes mémoire" v={nf.format(stats.summary.totalFlashcards)} /><Row k="Épreuves" v={nf.format(stats.summary.totalExams)} /></>,
        },
        {
          accent: col('content'),
          front: <Front title="Intégrité" big={`${healthy}/${stats.modules.length}`} sub="modules sans anomalie" />,
          back: <>{stats.modules.map((m) => <Row key={m.id} k={m.title} v={m.integrity.valid ? 'OK' : m.integrity.issues.join(', ')} cls={m.integrity.valid ? 'ac-good' : 'ac-bad'} />)}</>,
        },
      ],
      xp: [
        {
          accent: col('xp'),
          front: <Front title="XP totale" big={nf.format(u.totalXp)} sub={`moyenne ${nf.format(Math.round(u.avgXp))} · niveau max ${u.maxLevel}`} />,
          back: <><Row k="XP moyenne" v={nf.format(Math.round(u.avgXp))} /><Row k="Niveau moyen" v={u.avgLevel} /><Row k="Niveau maximum" v={u.maxLevel} /><Row k="Badges débloqués" v={nf.format(u.totalBadgesUnlocked)} /></>,
        },
        {
          accent: col('xp'),
          front: <Front title="Événement XP" big={controls.xpMultiplier > 1 ? `×${controls.xpMultiplier}` : 'Aucun'} sub={controls.xpMultiplier > 1 && controls.xpBoostUntil ? `actif jusqu’à ${hhmm(controls.xpBoostUntil)}` : 'XP normale pour tous les élèves'} />,
          back: <BoostPanel controls={controls} busy={busy} onApply={(c, ok) => void patch(c, ok)} />,
        },
        {
          accent: col('xp'),
          front: <Front title="Classement" big={top?.username || '—'} sub={controls.leaderboardFrozen ? 'classement gelé' : top ? `${nf.format(top.xp)} XP · niveau ${top.level}` : 'aucun joueur pour l’instant'} />,
          back: <>
            {stats.leaderboard.slice(0, 4).map((p) => <Row key={p.rank} k={`${p.rank}. ${p.username}`} v={`${nf.format(p.xp)} XP`} />)}
            {toggle('gel du classement', controls.leaderboardFrozen, 'leaderboardFrozen', 'Classement gelé', 'Classement dégelé', true)}
            <p className="ac-note">Gelé : chaque classement affiché reste figé tel qu’il était à sa première lecture, jusqu’au dégel.</p>
          </>,
        },
      ],
      comms: [
        {
          accent: col('comms'),
          front: <Front title="Bannière globale" big={controls.banner ? 'Active' : 'Aucune'} sub={controls.banner || 'Affichée en haut de toute l’application'} />,
          back: <>
            <textarea className="ac-in-field" rows={3} maxLength={200} aria-label="Texte de la bannière" value={banner} onChange={(e) => setBanner(e.target.value)} placeholder="Ex. : maintenance prévue ce soir à 22 h" />
            <button type="button" className="btn btn-primary ac-act" disabled={busy || !banner.trim()} onClick={() => void patch({ banner }, 'Bannière publiée')}>Publier la bannière</button>
            <button type="button" className="btn btn-soft ac-act" disabled={busy || !controls.banner} onClick={() => { setBanner(''); void patch({ banner: '' }, 'Bannière retirée'); }}>Retirer la bannière</button>
          </>,
        },
        {
          accent: col('comms'),
          front: <Front title="Diffusion" big="Notifier tous" sub="boîte de réception + notification push" />,
          back: <>
            <input className="ac-in-field" maxLength={80} aria-label="Titre" placeholder="Titre" value={bc.title} onChange={(e) => setBc({ ...bc, title: e.target.value })} />
            <textarea className="ac-in-field" rows={2} maxLength={240} aria-label="Message" placeholder="Message" value={bc.body} onChange={(e) => setBc({ ...bc, body: e.target.value })} />
            <ConfirmButton label="Envoyer à tous les comptes" danger disabled={busy || !bc.title.trim() || !bc.body.trim()} onConfirm={() => void sendBroadcast()} />
          </>,
        },
      ],
      sys: [
        {
          accent: col('sys'),
          front: <Front title="Exploitation" big={locked ? 'Verrouillé' : controls.maintenance ? 'Maintenance' : controls.readOnly ? 'Lecture seule' : 'Normal'} sub="état appliqué à toute l’API" />,
          back: <>
            {toggle('maintenance', controls.maintenance, 'maintenance', 'Maintenance activée', 'Maintenance levée', true)}
            {toggle('lecture seule', controls.readOnly, 'readOnly', 'Lecture seule activée', 'Lecture seule levée', true)}
            <p className="ac-note">Maintenance : l’API répond 503 sauf santé, état public et administration. Lecture seule : les écritures sont refusées. Sans disque persistant, ces états reviennent à normal au redémarrage du serveur.</p>
          </>,
        },
        {
          accent: col('sys'),
          front: <Front title="Serveur" big={stats.uptimeFormatted} sub={`${stats.system.processMemory.rss} · Node ${stats.system.nodeVersion}`} />,
          back: <><Row k="Disponibilité" v={stats.uptimeFormatted} /><Row k="Mémoire du processus" v={stats.system.processMemory.rss} /><Row k="Mémoire libre" v={`${stats.system.freeMemory} / ${stats.system.totalMemory}`} /><Row k="Persistance" v={stats.persistence.type} cls={stats.persistence.isSupabase ? 'ac-good' : 'ac-bad'} /><Row k="Santé globale" v={stats.summary.overallHealth} /></>,
        },
      ],
      audit: [{
        accent: col('audit'),
        front: <Front title="Journal d’audit" big={String(audit.length)} sub={audit[0] ? `dernier : ${audit[0].detail}` : 'aucune action enregistrée'} />,
        back: <>{audit.length ? audit.slice(0, 12).map((a, i) => <div className="ac-row" key={`${a.at}-${i}`}><span>{a.detail}</span><small>{hhmm(a.at)}</small></div>) : <p className="ac-note">Rien pour l’instant.</p>}</>,
      }],
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stats, controls, audit, busy, banner, bc, pw, locked]);

  const deck = active ? cards[active] || [] : MODULES.map((m) => cards[m.id]?.[0]).filter(Boolean);

  return (
    <div className="ac-root font-sans pattern-dots">
      {pw && <OrbitHub nodes={MODULES} active={active} mode={mode} onSelect={setActive} />}
      <header className="ac-head">
        <div className="ac-brand"><Mascot mood={mood} size={40} /><b>Akademia</b><span>Centre de contrôle</span></div>
        <div className="ac-sp" />
        {pw && <>
          <span className="ac-chip" data-s={mode}><span>{chip}</span></span>
          {active && <span className="ac-chip"><span>{MODULES.find((m) => m.id === active)?.label}</span></span>}
          <button type="button" className="btn btn-soft ac-sm" onClick={() => setActive(null)}>Vue d’ensemble</button>
          <button type="button" className="btn btn-soft ac-sm" onClick={() => void load()}>Actualiser</button>
          {controls && (
            <ConfirmButton
              danger
              className="ac-sm !w-auto !mt-0"
              label={locked ? 'Lever le verrouillage' : '⚠ Verrouillage total'}
              disabled={busy}
              onConfirm={() => void patch(locked ? { maintenance: false, readOnly: false, signupsOpen: true } : { maintenance: true, readOnly: true, signupsOpen: false }, locked ? 'Verrouillage levé' : 'Verrouillage total : API fermée, inscriptions fermées')}
            />
          )}
          <button type="button" className="btn btn-ghost ac-sm" onClick={() => logout()}>Déconnexion</button>
        </>}
      </header>
      {pw && <div className="ac-deck" key={active || 'overview'}>
        {deck.map((c, i) => c && <FlipCard key={`${active}-${i}`} index={i} {...c} wide={active ? c.wide : false} />)}
      </div>}
      {toast && <div className={`ac-toast${toast.err ? ' err' : ''}`} role="status">{toast.text}</div>}
      {!pw && (
        <div className="ac-login">
          <form onSubmit={onLogin}>
            <div style={{ display: 'grid', placeItems: 'center' }}><Mascot mood={mood} size={110} /></div>
            <h1>Centre de contrôle</h1>
            <p className="ac-note">Accès réservé à l’administrateur d’Akademia.</p>
            <input className="ac-in-field" type="password" autoComplete="current-password" aria-label="Mot de passe administrateur" placeholder="Mot de passe administrateur" value={draft} onChange={(e) => setDraft(e.target.value)} />
            <button type="submit" className="btn btn-primary btn-lg" disabled={busy || !draft}>Entrer</button>
          </form>
        </div>
      )}
    </div>
  );
}
