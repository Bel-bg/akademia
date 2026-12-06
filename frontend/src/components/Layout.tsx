import { Suspense, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Check,
  Crown,
  Folder,
  Grades,
  GraduationHat,
  Home,
  Logout,
  Newspaper,
  Sparkles,
  Star,
  TextBubble,
  User,
  Volume,
  VolumeCross,
} from '@getpapillon/papicons';
import { isMuted, setGlobalMuted, sfxClick } from '@/lib/sfx';
import { useAnnee, useMyModules } from '@/state/useAnnee';
import { badgeTier, levelProgress } from '@/lib/gamification';
import { cn, fmtNum } from '@/lib/utils';
import { useAuth } from '@/state/AuthContext';
import { useStore } from '@/state/Store';
import { FILIERES, FiliereId, useTheme } from '@/state/Theme';
import { classLabel, isBattleClass } from '@/lib/cursus';
import { Bar, Spinner } from './ui';
import Celebrations, { fireConfetti } from './Celebrations';
import { Mascot } from './Mascot';
import { SearchIcon } from './SearchIcon';
import { ConfettiBackdrop, FlameBadgeIcon } from './Decor';
import { CustomAvatar } from './CustomAvatar';
import { WeeklyBattleWinnerModal } from './WeeklyBattleWinnerModal';
import InstallPwaModal from './InstallPwaModal';
import UpdateBanner from './UpdateBanner';
import WarningModal from './WarningModal';
import ModeToggle from './ModeToggle';
import { useMode } from '@/lib/mode';
import NewPasswordModal from './NewPasswordModal';
import VersionBadge from './VersionBadge';
import PushPrompt from './PushPrompt';
import StudySprintBanner from './StudySprintBanner';
import { UnreadBadge } from './UnreadBadge';
import { useUnreadMessages } from '@/state/useUnread';
import { useNotifications } from '@/state/useNotifications';
import { fetchBattle, WeeklyBattleInfo } from '@/data/repo';
import { loadAllFormations } from '@/lib/content';
import { countUnseenUpdates, formationUpdateKey, moduleUpdateKey } from '@/lib/novelty';

const MOBILE_NAV = [
  { to: '/', label: 'Accueil', icon: Home, end: true },
  { to: '/modules', label: 'Cours', icon: Folder },
  { to: '/formations', label: 'Formations', icon: GraduationHat },
  { to: '/classement', label: 'Classement', icon: Crown },
];

function MoreDotsIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="12" cy="5" r="2" />
      <circle cx="12" cy="12" r="2" />
      <circle cx="12" cy="19" r="2" />
    </svg>
  );
}

const DESKTOP_NAV_GROUPS = [
  {
    label: 'Apprendre',
    items: [
      { to: '/', label: 'Accueil', icon: Home, end: true },
      { to: '/modules', label: 'Modules de cours', icon: Folder },
      { to: '/sprints', label: 'Sprint de révision', icon: Sparkles },
      { to: '/formations', label: 'Formations', icon: GraduationHat },
      { to: '/recherche', label: 'Rechercher', icon: SearchIcon },
    ],
  },
  {
    label: 'Communauté',
    items: [
      { to: '/classement', label: 'Classement', icon: Crown },
      { to: '/actu', label: 'Actualités & Battles', icon: Newspaper },
      { to: '/messages', label: 'Messages', icon: TextBubble },
      { to: '/notifications', label: 'Notifications', icon: Bell },
    ],
  },
  {
    label: 'Mon espace',
    items: [
      { to: '/resultats', label: 'Mes statistiques', icon: Grades },
      { to: '/succes', label: 'Mes badges', icon: Sparkles },
      { to: '/profil', label: 'Mon profil', icon: User },
    ],
  },
];

function Logo() {
  return (
    <Link to="/" className="group flex items-center gap-2.5">
      <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand text-white shadow-btn-brand transition-transform group-hover:scale-105">
        <GraduationHat size={22} />
      </span>
      <div className="leading-none">
        <span className="h-display block text-xl tracking-tight text-ink">Akademia</span>
        <span className="text-[10px] font-extrabold uppercase tracking-wider text-brand">Université</span>
      </div>
    </Link>
  );
}

function XpChip() {
  const { state } = useStore();
  const lp = levelProgress(state.xp);
  return (
    <Link
      to="/resultats"
      className="flex items-center gap-2 rounded-2xl border border-line/80 bg-card px-3 py-1.5 shadow-card transition hover:border-brand/40"
      title={`${fmtNum(state.xp)} XP cumulés · Niveau ${lp.level}`}
    >
      <FlameBadgeIcon size={22} />
      <div className="leading-none">
        <span className="font-display block text-xs font-extrabold text-ink">{fmtNum(state.xp)} XP</span>
        <span className="text-[10px] font-extrabold text-brand">Niv. {lp.level}</span>
      </div>
    </Link>
  );
}

/**
 * Modale de premier choix de filière (ARI ou AIP) si l'utilisateur n'en a pas encore.
 */
function FilierePromptModal() {
  const { needsSpecialite, setFiliere } = useTheme();
  const { updateProfile } = useAuth();
  const { setUserFiliere } = useStore();
  const [selected, setSelected] = useState<FiliereId | null>(null);
  const [saving, setSaving] = useState(false);

  if (!needsSpecialite) return null;

  const handleConfirm = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      await setFiliere(selected);
      await updateProfile({ filiere: selected });
      await setUserFiliere(selected);
      fireConfetti(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/60 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border-2 border-brand/20 bg-card p-6 shadow-pop sm:p-8">
        <ConfettiBackdrop />

        <div className="relative z-10 flex flex-col items-center text-center">
          <Mascot mood="thinking" size={120} />

          <h3 className="h-display mt-3 text-2xl text-ink">Bienvenue sur Akademia !</h3>
          <p className="mt-2 text-sm font-semibold text-muted">
            En 3ᵉ année d’Informatique de Gestion, choisis ta spécialité : elle adapte le thème de l’application et fait gagner des points à ton camp lors de la Battle hebdomadaire !
          </p>

          <div className="mt-5 grid w-full grid-cols-2 gap-3">
            {FILIERES.map((f) => {
              const active = selected === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSelected(f.id)}
                  className={cn(
                    'flex flex-col items-start justify-between rounded-2xl border-2 p-4 text-left transition',
                    active
                      ? 'border-brand bg-soft shadow-card'
                      : 'border-line/70 bg-card hover:border-brand/40',
                  )}
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="font-display text-lg font-extrabold">{f.id}</span>
                    {active && <Check size={18} className="text-brand" />}
                  </div>
                  <span className="mt-1 text-xs font-semibold text-muted">{f.full}</span>
                </button>
              );
            })}
          </div>

          <p className="mt-3 text-[11px] font-bold text-muted">
            Attention : la spécialité ne pourra plus être modifiée par la suite.
          </p>

          <button
            type="button"
            onClick={handleConfirm}
            disabled={saving || !selected}
            className="btn btn-primary btn-lg mt-5 w-full disabled:opacity-50"
          >
            {saving ? 'Enregistrement…' : 'Confirmer ma spécialité'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Layout() {
  const { user, signOut } = useAuth();
  const { state, online, pendingSync, syncError } = useStore();
  const { filiere, identity, customPseudo } = useTheme();
  const classe = classLabel(identity.programme, identity.annee, identity.filiere);
  const loc = useLocation();
  useEffect(() => {
    try {
      localStorage.setItem('akademia:seen', '1');
    } catch {
      /* ignore */
    }
  }, []);
  const navigate = useNavigate();
  const unread = useUnreadMessages();
  const { unread: notifUnread } = useNotifications();
  const inReader = loc.pathname.includes('/lire/');

  // Petit clic sonore sur tout bouton de l'interface (délégation : un seul écouteur pour toute l'appli).
  const [soundMuted, setSoundMuted] = useState(isMuted());
  const { mode, toggle: toggleMode } = useMode();
  const [topMenuOpen, setTopMenuOpen] = useState(false);
  const [tabMoreOpen, setTabMoreOpen] = useState(false);
  const topMenuRef = useRef<HTMLDivElement>(null);
  const tabMoreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setTopMenuOpen(false);
    setTabMoreOpen(false);
  }, [loc.pathname]);

  useEffect(() => {
    if (!topMenuOpen && !tabMoreOpen) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (topMenuOpen && topMenuRef.current && !topMenuRef.current.contains(target)) setTopMenuOpen(false);
      if (tabMoreOpen && tabMoreRef.current && !tabMoreRef.current.contains(target)) setTabMoreOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setTopMenuOpen(false); setTabMoreOpen(false); }
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); window.removeEventListener('keydown', onKey); };
  }, [topMenuOpen, tabMoreOpen]);
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const btn = target?.closest('button, [role="button"]') as HTMLButtonElement | null;
      if (btn && !btn.disabled) sfxClick();
    };
    window.addEventListener('click', onClick);
    return () => window.removeEventListener('click', onClick);
  }, []);
  const toggleSound = () => { const next = !soundMuted; setGlobalMuted(next); setSoundMuted(next); };

  const [battle, setBattle] = useState<WeeklyBattleInfo | null>(null);
  const inBattle = isBattleClass(identity.programme, identity.annee);

  // Raccourcis : « / » ou Ctrl/⌘ + K ouvrent la recherche (sauf pendant la saisie dans un champ).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing = !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
      const combo = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k';
      if (combo || (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey)) {
        e.preventDefault();
        navigate('/recherche');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate]);

  useEffect(() => {
    if (!inBattle) {
      setBattle(null);
      return;
    }
    let alive = true;
    fetchBattle()
      .then((res) => {
        if (alive) setBattle(res.currentBattle);
      })
      .catch(() => {
        /* ignore */
      });
    return () => {
      alive = false;
    };
  }, [inBattle]);

  const modules = useMyModules();

  // Pastille « mise à jour disponible » sur Modules/Formations dans la navigation.
  const [formationUpdates, setFormationUpdates] = useState(0);
  useEffect(() => {
    let alive = true;
    loadAllFormations()
      .then((all) => {
        if (!alive) return;
        const mine = all.filter((f) => modules.some((m) => m.id === f.moduleId));
        setFormationUpdates(countUnseenUpdates(mine.map((f) => ({ key: formationUpdateKey(f.moduleId, f.id), updatedAt: f.updatedAt }))));
      })
      .catch(() => undefined);
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modules.length, loc.pathname]);
  const moduleUpdates = countUnseenUpdates(modules.map((m) => ({ key: moduleUpdateKey(m.id), updatedAt: m.updatedAt })));

  const totalChapters = modules.reduce((acc, m) => acc + m.chapters.length, 0);
  const readChapters = Object.values(state.chaptersRead ?? {}).reduce(
    (acc, list) => acc + (Array.isArray(list) ? list.length : 0),
    0,
  );
  const globalPct = totalChapters ? Math.min(100, Math.round((readChapters / totalChapters) * 100)) : 0;
  const lp = levelProgress(state.xp);
  const displayName = user?.username || customPseudo;

  return (
    <div className="min-h-screen bg-bg text-ink transition-colors duration-300 lg:pl-64">
      {/* Sidebar Desktop Playful Soft UI */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-line/70 bg-card/80 p-4 shadow-sm backdrop-blur-md lg:flex">
        <div className="px-2 pt-2">
          {/* <Logo /> */}
        </div>

        {/* Carte de Statut Étudiant & Mascotte */}
        <div className="mt-6 rounded-3xl border border-line/60 bg-soft/60 p-4 shadow-card">
          <div className="flex items-center gap-3">
            <CustomAvatar name={displayName} filiere={filiere} size={44} showBadge characterId={state.characterId} badgeTier={badgeTier(state)} />
            <div className="min-w-0 flex-1">
              <div className="truncate font-display text-sm font-extrabold text-ink">{displayName}</div>
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-muted">
                <span className="rounded-md bg-brand px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                  {classe}
                </span>
                <span>Niv. {lp.level}</span>
              </div>
            </div>
          </div>

          <div className="mt-3">
            <div className="mb-1 flex justify-between text-[11px] font-bold text-muted">
              <span>Progression cours</span>
              <span>{globalPct}%</span>
            </div>
            <Bar value={globalPct} />
          </div>
        </div>

        {/* Liens de Navigation Desktop */}
        <nav className="mt-5 flex flex-1 flex-col gap-4 overflow-y-auto px-1">
          {DESKTOP_NAV_GROUPS.map((g) => (
            <div key={g.label} className="flex flex-col gap-1">
              <div className="px-3.5 pb-0.5 text-[10px] font-extrabold uppercase tracking-wider text-muted/80">
                {g.label}
              </div>
              {g.items.map((n) => (
                <NavLink
                  key={n.to}
                  to={n.to}
                  end={n.end}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3.5 rounded-2xl px-3.5 py-2 font-display text-sm font-extrabold transition-all',
                      isActive
                        ? 'bg-brand text-white shadow-btn-brand'
                        : 'text-muted hover:bg-soft hover:text-ink',
                    )}
                >
                  <n.icon size={20} />
                  <span>{n.label}</span>
                  {n.to === '/messages' && <UnreadBadge count={unread} className="ml-auto" />}
                  {n.to === '/modules' && <UnreadBadge count={moduleUpdates} className="ml-auto" />}
                  {n.to === '/formations' && <UnreadBadge count={formationUpdates} className="ml-auto" />}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        {/* Bas de Sidebar : Mascotte d'encouragement + Déconnexion */}
        <div className="mt-auto pt-3 border-t border-line/60">
          <div className="flex items-center justify-between px-2">
            <div className="flex items-center gap-2">
              <Mascot mood="happy" size={38} />
              <span className="text-[11px] font-extrabold text-muted">Prêt à réviser ?</span>
            </div>
            <button
              type="button"
              onClick={() => void signOut()}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-muted hover:bg-bad/10 hover:text-bad transition"
              title="Se déconnecter"
              aria-label="Se déconnecter"
            >
              <Logout size={18} />
            </button>
          </div>
          <VersionBadge className="mt-2 block px-2" />
        </div>
      </aside>

      {/* Header Mobile & Desktop */}
      <header className="sticky top-0 z-30 border-b border-line/60 bg-bg/90 backdrop-blur-md">
        <div className="mx-auto flex h-15 max-w-6xl items-center justify-between gap-2 px-3 py-2 sm:px-4 sm:py-2.5">
          <div className="flex min-w-0 items-center gap-2 lg:hidden">
            <Logo />
          </div>
          <div className="hidden items-center gap-2 text-sm font-extrabold text-muted lg:flex">
            <span>
              Salut <b className="text-ink">{displayName}</b> · Prêt à gagner de l'XP avec la classe{' '}
              <b className="text-brand">{classe}</b> ?
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <XpChip />
            {/* Actions complètes sur >= sm */}
            <div className="hidden items-center gap-2 sm:flex">
              <button
                type="button"
                onClick={toggleSound}
                className="flex h-9 w-9 items-center justify-center rounded-2xl border border-line/80 bg-card text-muted hover:text-brand shadow-card transition"
                aria-label={soundMuted ? 'Activer le son' : 'Couper le son'}
                aria-pressed={!soundMuted}
                title={soundMuted ? 'Activer le son' : 'Couper le son'}
              >
                {soundMuted ? <VolumeCross size={18} /> : <Volume size={18} />}
              </button>
              <ModeToggle />
              <Link
                to="/recherche"
                className="flex h-9 w-9 items-center justify-center rounded-2xl border border-line/80 bg-card text-muted hover:text-brand shadow-card transition"
                aria-label="Rechercher dans les cours"
                title="Rechercher dans les cours  ( / )"
              >
                <SearchIcon size={18} />
              </Link>
              <Link
                to="/notifications"
                className="relative flex h-9 w-9 items-center justify-center rounded-2xl border border-line/80 bg-card text-muted hover:text-brand shadow-card transition"
                aria-label={notifUnread > 0 ? `Notifications : ${notifUnread} non lue${notifUnread > 1 ? 's' : ''}` : 'Notifications'}
                title="Notifications"
              >
                <Bell size={18} />
                <UnreadBadge count={notifUnread} className="absolute -right-1.5 -top-1.5" />
              </Link>
              <Link
                to="/messages"
                className="relative flex h-9 w-9 items-center justify-center rounded-2xl border border-line/80 bg-card text-muted hover:text-brand shadow-card transition"
                aria-label={unread > 0 ? `Messagerie : ${unread} message${unread > 1 ? 's' : ''} non lu${unread > 1 ? 's' : ''}` : 'Messagerie'}
                title={unread > 0 ? `${unread} message${unread > 1 ? 's' : ''} non lu${unread > 1 ? 's' : ''}` : 'Messagerie'}
              >
                <TextBubble size={18} />
                <UnreadBadge count={unread} className="absolute -right-1.5 -top-1.5" />
              </Link>
            </div>

            <Link to="/profil" className="flex items-center sm:ml-1" aria-label="Voir mon profil">
              <CustomAvatar name={displayName} filiere={filiere} size={34} showBadge characterId={state.characterId} badgeTier={badgeTier(state)} />
            </Link>

            {/* Menu 3 points vertical sur mobile (< sm) */}
            <div ref={topMenuRef} className="relative sm:hidden">
              <button
                type="button"
                onClick={() => setTopMenuOpen((o) => !o)}
                aria-expanded={topMenuOpen}
                aria-haspopup="menu"
                aria-label="Plus d’options"
                className="relative flex h-9 w-9 items-center justify-center rounded-2xl border border-line/80 bg-card text-muted shadow-card transition hover:text-brand"
              >
                <MoreDotsIcon size={18} />
                <UnreadBadge count={unread + notifUnread} className="absolute -right-1.5 -top-1.5" />
              </button>

              {topMenuOpen && (
                <div
                  role="menu"
                  aria-label="Options rapides"
                  className="absolute right-0 mt-2 w-60 origin-top-right rounded-3xl border border-line/80 bg-card p-2 shadow-pop animate-pop z-50"
                >
                  <Link
                    to="/recherche"
                    role="menuitem"
                    onClick={() => setTopMenuOpen(false)}
                    className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-extrabold text-ink transition hover:bg-soft"
                  >
                    <SearchIcon size={18} className="text-brand" />
                    <span>Rechercher</span>
                  </Link>
                  <Link
                    to="/notifications"
                    role="menuitem"
                    onClick={() => setTopMenuOpen(false)}
                    className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-extrabold text-ink transition hover:bg-soft"
                  >
                    <Bell size={18} className="text-brand" />
                    <span>Notifications</span>
                    <UnreadBadge count={notifUnread} className="ml-auto" />
                  </Link>
                  <Link
                    to="/messages"
                    role="menuitem"
                    onClick={() => setTopMenuOpen(false)}
                    className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-extrabold text-ink transition hover:bg-soft"
                  >
                    <TextBubble size={18} className="text-brand" />
                    <span>Messagerie</span>
                    <UnreadBadge count={unread} className="ml-auto" />
                  </Link>
                  <div className="my-1 border-t border-line/60" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => { toggleSound(); setTopMenuOpen(false); }}
                    className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm font-extrabold text-ink transition hover:bg-soft"
                  >
                    {soundMuted ? <VolumeCross size={18} className="text-muted" /> : <Volume size={18} className="text-brand" />}
                    <span>{soundMuted ? 'Activer le son' : 'Couper le son'}</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => { toggleMode(); setTopMenuOpen(false); }}
                    className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm font-extrabold text-ink transition hover:bg-soft"
                  >
                    <Sparkles size={18} className="text-brand" />
                    <span>{mode === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}</span>
                  </button>
                  <div className="my-1 border-t border-line/60" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => { setTopMenuOpen(false); void signOut(); }}
                    className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm font-extrabold text-bad transition hover:bg-bad/10"
                  >
                    <Logout size={18} />
                    <span>Se déconnecter</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Contenu principal */}
      <main className={cn('mx-auto px-3 py-4 pb-28 sm:px-4 sm:py-5 lg:py-7 lg:pb-12', inReader ? 'max-w-6xl' : 'max-w-5xl')}>
        {!online && (
          <p role="status" className="mb-4 rounded-2xl border border-accent/30 bg-accent/10 px-4 py-3 text-sm font-bold text-accent">
            Hors connexion : les cours disponibles restent lisibles et ta progression sera synchronisée au retour du réseau.
          </p>
        )}
        {online && pendingSync > 0 && (
          <p role="status" className="mb-4 rounded-2xl border border-accent/30 bg-accent/10 px-4 py-3 text-sm font-bold text-accent">
            Synchronisation en attente : {pendingSync} action{pendingSync > 1 ? 's' : ''} à envoyer.
          </p>
        )}
        {syncError && (
          <p role="alert" className="mb-4 rounded-2xl border border-bad/30 bg-bad/10 px-4 py-3 text-sm font-bold text-bad">
            Synchronisation : {syncError}
          </p>
        )}
        <StudySprintBanner />
        <Suspense fallback={<Spinner />}>
          <Outlet />
        </Suspense>
      </main>

      {/* Bottom Navigation Bar Mobile-First (4 onglets principaux + menu Plus ⋮) */}
      <nav
        aria-label="Navigation mobile"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line/70 bg-card/95 px-1.5 pb-[env(safe-area-inset-bottom)] pt-1 shadow-[0_-4px_20px_rgb(0_0_0/0.05)] backdrop-blur-md lg:hidden"
      >
        {MOBILE_NAV.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.end}
            className={({ isActive: active }) => {
              const isActive = active || (n.to === '/modules' && loc.pathname.startsWith('/m/'));
              return cn(
                'flex flex-col items-center justify-center gap-0.5 rounded-2xl py-2 text-[11px] font-extrabold transition',
                isActive ? 'text-brand' : 'text-muted hover:text-ink',
              );
            }}
          >
            {({ isActive: active }) => {
              const isActive = active || (n.to === '/modules' && loc.pathname.startsWith('/m/'));
              return (
              <>
                <span
                  className={cn(
                    'relative flex h-8 w-11 items-center justify-center rounded-full transition-all',
                    isActive && 'bg-soft scale-105',
                  )}
                >
                  <n.icon size={21} />
                  {n.to === '/modules' && moduleUpdates > 0 && <UnreadBadge count={moduleUpdates} className="absolute -right-1 -top-1" />}
                  {n.to === '/formations' && formationUpdates > 0 && <UnreadBadge count={formationUpdates} className="absolute -right-1 -top-1" />}
                </span>
                <span className="truncate max-w-full">{n.label}</span>
              </>
              );
            }}
          </NavLink>
        ))}

        {/* 5e bouton : Plus (3 points verticaux) ouvrant les pages secondaires */}
        <div ref={tabMoreRef} className="relative flex items-center justify-center">
          <button
            type="button"
            onClick={() => setTabMoreOpen((o) => !o)}
            aria-expanded={tabMoreOpen}
            aria-haspopup="menu"
            aria-label="Plus de rubriques"
            className={cn(
              'flex w-full flex-col items-center justify-center gap-0.5 rounded-2xl py-2 text-[11px] font-extrabold transition',
              tabMoreOpen || ['/profil', '/actu', '/messages', '/notifications', '/resultats', '/succes', '/recherche', '/explorer', '/sprints'].some((p) => loc.pathname.startsWith(p))
                ? 'text-brand'
                : 'text-muted hover:text-ink',
            )}
          >
            <span
              className={cn(
                'relative flex h-8 w-11 items-center justify-center rounded-full transition-all',
                tabMoreOpen && 'bg-soft scale-105',
              )}
            >
              <MoreDotsIcon size={21} />
              <UnreadBadge count={unread + notifUnread} className="absolute -right-1 -top-1" />
            </span>
            <span>Plus</span>
          </button>

          {tabMoreOpen && (
            <div
              role="menu"
              aria-label="Autres rubriques"
              className="absolute bottom-[calc(100%+0.6rem)] right-1 w-64 origin-bottom-right rounded-3xl border border-line/80 bg-card p-2 shadow-pop animate-pop z-50"
            >
              {[
                { to: '/profil', label: 'Mon profil', icon: User },
                { to: '/actu', label: 'Actualités & Battles', icon: Newspaper },
                { to: '/messages', label: 'Messages', icon: TextBubble, badge: unread },
                { to: '/notifications', label: 'Notifications', icon: Bell, badge: notifUnread },
                { to: '/sprints', label: 'Sprint de révision', icon: Sparkles },
                { to: '/resultats', label: 'Mes statistiques', icon: Grades },
                { to: '/succes', label: 'Mes badges', icon: Sparkles },
                { to: '/recherche', label: 'Rechercher', icon: SearchIcon },
                { to: '/explorer', label: 'Explorer les filières', icon: Star },
              ].map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  role="menuitem"
                  onClick={() => setTabMoreOpen(false)}
                  className={cn(
                    'flex items-center gap-3 rounded-2xl px-3 py-2 text-sm font-extrabold transition',
                    loc.pathname.startsWith(item.to)
                      ? 'bg-soft text-brand'
                      : 'text-ink hover:bg-soft/70',
                  )}
                >
                  <item.icon size={18} className="shrink-0 text-brand" />
                  <span className="truncate">{item.label}</span>
                  {item.badge ? <UnreadBadge count={item.badge} className="ml-auto" /> : null}
                </Link>
              ))}
            </div>
          )}
        </div>
      </nav>

      <NewPasswordModal />
      <WeeklyBattleWinnerModal battle={battle} />
      <FilierePromptModal />
      <InstallPwaModal />
      <UpdateBanner />
      <WarningModal />
      <PushPrompt />
      <Celebrations />
    </div>
  );
}
