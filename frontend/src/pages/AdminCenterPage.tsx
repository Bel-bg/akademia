import { FormEvent, ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import OrbitHub, { HubMode, HubNode } from '@/components/admin/OrbitHub';
import { AdminAuthError, AdminStats, AuditEntry, Controls, adminApi } from '@/lib/adminApi';
import './adminCenter.css';

const KEY = 'akademia:admin-pw';
const POLL_MS = 20_000;
const MODULES: HubNode[] = [
  { id: 'users', label: 'Utilisateurs', color: '#6ea8ff' },
  { id: 'content', label: 'Contenu', color: '#2dd4bf' },
  { id: 'xp', label: 'XP & classement', color: '#fbbf24' },
  { id: 'comms', label: 'Communication', color: '#f472b6' },
  { id: 'sys', label: 'Système', color: '#a78bfa' },
  { id: 'audit', label: 'Journal', color: '#fb7185' },
];
type CardMap = Record<string, { accent: string; front: ReactNode; back: ReactNode }[]>;
const nf = new Intl.NumberFormat('fr-FR');

function readPassword(): string {
  try { return sessionStorage.getItem(KEY) || ''; } catch { return ''; }
}

// Bouton à double clic : le premier clic demande confirmation (2,5 s), le second exécute.
function ConfirmButton({ label, danger, disabled, onConfirm }: { label: string; danger?: boolean; disabled?: boolean; onConfirm: () => void }) {
  const [armed, setArmed] = useState(false);
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (
    <button
      type="button"
      className={`ac-act${danger ? ' dg' : ''}`}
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

function FlipCard({ accent, index, front, back }: { accent: string; index: number; front: ReactNode; back: ReactNode }) {
  const [flip, setFlip] = useState(false);
  return (
    <div className="ac-cw" style={{ ['--a' as string]: accent, animationDelay: `${index * 70}ms` }}>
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
  <><h3 className="ac-h">{title}</h3><div className="ac-big">{big}</div><div className="ac-sub">{sub}</div></>
);
const Row = ({ k, v, cls }: { k: string; v: ReactNode; cls?: string }) => (
  <div className="ac-row"><span>{k}</span><small className={cls}>{v}</small></div>
);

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

  const say = useCallback((text: string, err = false) => {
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

  const patch = async (change: Partial<Controls>, okText: string) => {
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
  };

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

  const mode: HubMode = controls?.maintenance ? 'maintenance' : controls?.readOnly ? 'readonly' : 'ok';
  const chip = mode === 'maintenance' ? 'MAINTENANCE' : mode === 'readonly' ? 'LECTURE SEULE' : controls ? 'OPÉRATIONNEL' : 'HORS LIGNE';

  const cards = useMemo<CardMap>(() => {
    if (!stats || !controls) return {} as CardMap;
    const u = stats.users;
    const healthy = stats.modules.filter((m) => m.integrity.valid).length;
    const col = (id: string) => MODULES.find((m) => m.id === id)!.color;
    const toggle = (label: string, on: boolean, key: 'maintenance' | 'readOnly' | 'signupsOpen', onText: string, offText: string, danger: boolean) => (
      <ConfirmButton
        label={`${on ? 'Désactiver' : 'Activer'} : ${label}`}
        danger={danger && !on}
        disabled={busy}
        onConfirm={() => void patch({ [key]: !on } as Partial<Controls>, on ? offText : onText)}
      />
    );
    return {
      users: [{
        accent: col('users'),
        front: <Front title="Comptes" big={nf.format(u.totalUsers)} sub={`${u.activeStreaks} séries actives · ${u.dailyGoalMetToday} objectifs atteints aujourd’hui`} />,
        back: <>
          <Row k="ARI" v={nf.format(u.ariCount)} /><Row k="AIP" v={nf.format(u.aipCount)} /><Row k="Autres" v={nf.format(u.otherCount)} />
          <Row k="Inscriptions" v={controls.signupsOpen ? 'ouvertes' : 'fermées'} cls={controls.signupsOpen ? 'ac-good' : 'ac-bad'} />
          {toggle('inscriptions fermées', !controls.signupsOpen, 'signupsOpen', 'Inscriptions fermées', 'Inscriptions rouvertes', true)}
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
          front: <Front title="Classement" big={stats.leaderboard[0]?.username || '—'} sub={stats.leaderboard[0] ? `${nf.format(stats.leaderboard[0].xp)} XP · niveau ${stats.leaderboard[0].level}` : 'aucun joueur pour l’instant'} />,
          back: <>{stats.leaderboard.length ? stats.leaderboard.map((p) => <Row key={p.rank} k={`${p.rank}. ${p.username}`} v={`${nf.format(p.xp)} XP`} />) : <p className="ac-note">Aucun joueur classé.</p>}</>,
        },
      ],
      comms: [
        {
          accent: col('comms'),
          front: <Front title="Bannière globale" big={controls.banner ? 'Active' : 'Aucune'} sub={controls.banner || 'Affichée en haut de toute l’application'} />,
          back: <>
            <textarea className="ac-in-field" rows={3} maxLength={200} aria-label="Texte de la bannière" value={banner} onChange={(e) => setBanner(e.target.value)} placeholder="Ex. : maintenance prévue ce soir à 22 h" />
            <button type="button" className="ac-act" disabled={busy || !banner.trim()} onClick={() => void patch({ banner }, 'Bannière publiée')}>Publier la bannière</button>
            <button type="button" className="ac-act" disabled={busy || !controls.banner} onClick={() => { setBanner(''); void patch({ banner: '' }, 'Bannière retirée'); }}>Retirer la bannière</button>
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
          front: <Front title="Exploitation" big={controls.maintenance ? 'Maintenance' : controls.readOnly ? 'Lecture seule' : 'Normal'} sub="état appliqué à toute l’API" />,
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
        back: <>{audit.length ? audit.slice(0, 12).map((a, i) => <div className="ac-row" key={`${a.at}-${i}`}><span>{a.detail}</span><small>{new Date(a.at).toLocaleTimeString('fr-FR')}</small></div>) : <p className="ac-note">Rien pour l’instant.</p>}</>,
      }],
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stats, controls, audit, busy, banner, bc, pw]);

  const deck = active ? cards[active] || [] : MODULES.map((m) => cards[m.id]?.[0]).filter(Boolean);

  return (
    <div className="ac-root">
      {pw && <OrbitHub nodes={MODULES} active={active} mode={mode} onSelect={setActive} />}
      <header className="ac-head">
        <div className="ac-brand"><b>AKADEMIA</b><span>Centre de contrôle</span></div>
        <div className="ac-sp" />
        {pw && <>
          <span className="ac-chip" data-s={mode}>{chip}</span>
          {active && <span className="ac-chip">{MODULES.find((m) => m.id === active)?.label}</span>}
          <button type="button" className="ac-btn" onClick={() => setActive(null)}>Vue d’ensemble</button>
          <button type="button" className="ac-btn" onClick={() => void load()}>Actualiser</button>
          <button type="button" className="ac-btn dg" onClick={() => logout()}>Déconnexion</button>
        </>}
      </header>
      {pw && <div className="ac-deck" key={active || 'overview'}>
        {deck.map((c, i) => c && <FlipCard key={`${active}-${i}`} index={i} accent={c.accent} front={c.front} back={c.back} />)}
      </div>}
      {toast && <div className={`ac-toast${toast.err ? ' err' : ''}`} role="status">{toast.text}</div>}
      {!pw && (
        <div className="ac-login">
          <form onSubmit={onLogin}>
            <h1>CENTRE DE CONTRÔLE</h1>
            <p className="ac-note">Accès réservé à l’administrateur.</p>
            <input className="ac-in-field" type="password" autoComplete="current-password" aria-label="Mot de passe administrateur" placeholder="Mot de passe administrateur" value={draft} onChange={(e) => setDraft(e.target.value)} />
            <button type="submit" className="ac-act" disabled={busy || !draft}>Entrer</button>
          </form>
        </div>
      )}
    </div>
  );
}
