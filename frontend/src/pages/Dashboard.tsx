import PartnerSlot from '@/components/PartnerSlot';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Crown,
  Folder,
  GraduationHat,
  Sparkles,
  Star,
  Tasks,
} from '@getpapillon/papicons';
import { Bar, Ring } from '@/components/ui';
import { useMyModules } from '@/state/useAnnee';
import { classLabel, isBattleClass } from '@/lib/cursus';
import { levelProgress, nextTier, tierFor, XP } from '@/lib/gamification';
import { dueByModule, weakChapters } from '@/lib/adaptive';
import { moduleRatio, nextChapter } from '@/lib/stats';
import { cn, fmtDate, fmtNum, fmtScore } from '@/lib/utils';
import { useAuth } from '@/state/AuthContext';
import { useStore } from '@/state/Store';
import { useTheme } from '@/state/Theme';
import { Mascot } from '@/components/Mascot';
import { FlameBadgeIcon, FourPointStar, PartyPopperIcon, TrophyBadgeIcon } from '@/components/Decor';

export default function Dashboard() {
  const { state } = useStore();
  const { user } = useAuth();
  const modules = useMyModules();
  const { theme, identity, filiere, customPseudo } = useTheme();
  const classe = classLabel(identity.programme, identity.annee, identity.filiere);
  const inBattle = isBattleClass(identity.programme, identity.annee) && !!filiere;
  const lp = levelProgress(state.xp);
  const tier = tierFor(lp.level);
  const nt = nextTier(lp.level);
  const goalRatio = Math.min(1, state.daily.xp / state.dailyGoal);
  const dueMods = dueByModule(state, modules);
  const due = dueMods.reduce((n, d) => n + d.questions + d.cards, 0);
  const weak = weakChapters(state, modules).slice(0, 3);
  const last = state.attempts[0];
  const resume =
    modules.find((m) => (state.chaptersRead[m.id]?.length ?? 0) > 0 && moduleRatio(state, m) < 1) ??
    modules[0];
  const nc = resume ? nextChapter(state, resume) : undefined;
  const hasRead = Object.values(state.chaptersRead).some((l) => l.length > 0);
  const hasQcm = state.attempts.some((a) => a.kind === 'qcm' || a.kind === 'blitz' || a.kind === 'review');
  const hasFormation = Object.values(state.formations ?? {}).some((l) => l.length > 0);
  const firstSteps = [
    { done: hasRead, label: 'Lis ton premier chapitre', to: resume && nc ? `/m/${resume.id}/lire/${nc.id}` : '/modules' },
    { done: hasQcm, label: 'Teste-toi avec un QCM', to: resume ? `/m/${resume.id}/qcm` : '/modules' },
    { done: hasFormation, label: 'Essaie une formation guidée', to: '/formations' },
  ];
  const showStart = state.xp < 500 && firstSteps.some((x) => !x.done);
  const displayName = user && !user.guest ? user.username : customPseudo;

  return (
    <div className="space-y-5">
      {/* ==================== HERO COMPACT & STABLE ==================== */}
      <section className="relative overflow-hidden rounded-3xl bg-brand p-5 text-white shadow-pop sm:rounded-4xl sm:p-7">
        <FourPointStar size={24} color="rgb(255 255 255 / 0.2)" className="pointer-events-none absolute right-6 top-5" />
        <FourPointStar size={16} color="rgb(255 255 255 / 0.16)" className="pointer-events-none absolute bottom-5 left-6" />

        <div className="relative z-10 grid items-center gap-4 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-6">
          <div className="mx-auto shrink-0 sm:mx-0">
            <Mascot mood="happy" graduationCap size={116} />
          </div>

          <div className="min-w-0 text-center sm:text-left">
            <div className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white backdrop-blur-sm">
              <GraduationHat size={14} className="shrink-0" />
              <span className="truncate">
                {classe} · Niv. {lp.level} ({tier.name})
              </span>
            </div>

            <h1 className="h-display mt-2 text-2xl leading-tight sm:text-3xl">
              Salut {displayName} !
            </h1>

            <p className="mt-1 text-xs font-bold text-white/90 sm:text-sm">
              {fmtNum(lp.current)} / {fmtNum(lp.needed)} XP vers le niveau {lp.level + 1}
              {nt && <span className="hidden sm:inline"> · palier {nt.name}</span>}
            </p>

            <div className="mx-auto mt-2.5 h-2.5 w-full max-w-md overflow-hidden rounded-full bg-black/20 sm:mx-0">
              <div
                className="h-full rounded-full bg-gold transition-all duration-500"
                style={{ width: `${Math.max(8, lp.ratio * 100)}%` }}
              />
            </div>

            {nc && resume && (
              <div className="mt-4 flex justify-center sm:justify-start">
                <Link
                  to={`/m/${resume.id}/lire/${nc.id}`}
                  className={cn(
                    'btn max-w-full px-4 py-2.5 text-sm sm:px-6 sm:py-3',
                    theme === 'violet'
                      ? 'btn-primary'
                      : 'bg-white text-slate-900 shadow-[0_4px_0_0_rgba(0,0,0,0.18)] hover:brightness-95',
                  )}
                >
                  <span className="truncate">
                    {(state.chaptersRead[resume.id]?.length ?? 0) > 0 ? 'Reprendre' : 'Commencer'} : {nc.title}
                  </span>
                  <ArrowRight size={17} className="shrink-0" />
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ==================== STATUT RAPIDE (4 TUILES ALIGNÉES) ==================== */}
      <section className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
        <div className="card flex h-full min-w-0 items-center gap-3 p-3.5 sm:p-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-soft sm:h-11 sm:w-11">
            <FlameBadgeIcon size={24} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[11px] font-extrabold uppercase tracking-wide text-muted">Série</div>
            <div className="h-display truncate text-lg leading-tight sm:text-xl">{state.streak} j</div>
            <div className="truncate text-[11px] font-bold text-muted">Record {state.bestStreak} j</div>
          </div>
        </div>

        <div className="card flex h-full min-w-0 items-center gap-3 p-3.5 sm:p-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-soft text-brand sm:h-11 sm:w-11">
            <Star size={22} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[11px] font-extrabold uppercase tracking-wide text-muted">XP Total</div>
            <div className="h-display truncate text-lg leading-tight sm:text-xl">{fmtNum(state.xp)}</div>
            <div className="truncate text-[11px] font-bold text-muted">{tier.name}</div>
          </div>
        </div>

        <div className="card flex h-full min-w-0 items-center gap-3 p-3.5 sm:p-4">
          <div className="shrink-0">
            <Ring value={goalRatio} size={44} stroke={5} color="rgb(var(--good))">
              <Tasks size={16} className="text-good" />
            </Ring>
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[11px] font-extrabold uppercase tracking-wide text-muted">Objectif</div>
            <div className="h-display truncate text-lg leading-tight sm:text-xl">
              {state.daily.xp}/{state.dailyGoal}
            </div>
            <div className="flex items-center gap-1 truncate text-[11px] font-bold text-muted">
              {goalRatio >= 1 ? (
                <>
                  <span className="truncate">Atteint !</span>
                  <PartyPopperIcon size={13} className="shrink-0" />
                </>
              ) : (
                <span className="truncate">+{XP.dailyBonus} XP bonus</span>
              )}
            </div>
          </div>
        </div>

        <Link
          to="/classement"
          className="card flex h-full min-w-0 items-center gap-3 p-3.5 transition hover:-translate-y-0.5 hover:shadow-pop sm:p-4"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-soft sm:h-11 sm:w-11">
            <TrophyBadgeIcon size={24} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[11px] font-extrabold uppercase tracking-wide text-muted">Classement</div>
            <div className="h-display truncate text-lg leading-tight sm:text-xl">{classe}</div>
            <div className="truncate text-[11px] font-bold text-brand">Voir le rang →</div>
          </div>
        </Link>
      </section>

      {/* ==================== PREMIERS PAS (nouveaux utilisateurs) ==================== */}
      {showStart && (
        <section className="card border-2 border-brand/25 p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="h-display text-lg sm:text-xl">Pour bien démarrer</h2>
            <span className="shrink-0 text-xs font-extrabold text-muted">
              {firstSteps.filter((x) => x.done).length}/{firstSteps.length}
            </span>
          </div>
          <ol className="grid gap-2.5 sm:grid-cols-3">
            {firstSteps.map((x, i) => (
              <li key={x.label} className="min-w-0">
                <Link
                  to={x.to}
                  className={cn(
                    'flex h-full min-w-0 items-center gap-3 rounded-2xl border p-3 transition hover:-translate-y-0.5 hover:shadow-card',
                    x.done ? 'border-good/40 bg-good/10' : 'border-line/70 bg-card',
                  )}
                >
                  <span
                    className={cn(
                      'flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-display text-xs font-extrabold',
                      x.done ? 'bg-good text-white' : 'bg-soft text-brand',
                    )}
                  >
                    {x.done ? '✓' : i + 1}
                  </span>
                  <span className={cn('min-w-0 flex-1 text-xs font-extrabold sm:text-sm', x.done && 'text-muted line-through')}>
                    {x.label}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* ==================== PRIORITÉS DU JOUR (révisions + renforcement) ==================== */}
      {(due > 0 || weak.length > 0) && (
        <section className="grid gap-4 lg:grid-cols-2 lg:items-start">
          {due > 0 && (
            <div className={cn('card min-w-0 space-y-3 border-2 border-brand/20 bg-soft/50 p-4 sm:p-5', weak.length === 0 && 'lg:col-span-2')}>
              <div className="flex items-center gap-2.5">
                <FlameBadgeIcon size={24} className="shrink-0" />
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-base font-extrabold sm:text-lg">
                    {due} élément{due > 1 ? 's' : ''} à réviser
                  </h2>
                  <p className="truncate text-xs font-bold text-muted">
                    Répétition espacée du jour
                  </p>
                </div>
              </div>
              <ul className={cn('grid gap-2', weak.length === 0 && 'sm:grid-cols-2')}>
                {dueMods.slice(0, 4).map((d) => (
                  <li key={d.moduleId} className="flex min-w-0 items-center justify-between gap-2.5 rounded-2xl border border-line/70 bg-card p-3">
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-display text-sm font-extrabold">{d.title}</div>
                      <div className="truncate text-[11px] font-bold text-muted">
                        {d.questions > 0 && `${d.questions} QCM`}
                        {d.questions > 0 && d.cards > 0 && ' · '}
                        {d.cards > 0 && `${d.cards} carte${d.cards > 1 ? 's' : ''}`}
                      </div>
                    </div>
                    <Link
                      to={d.questions > 0 ? `/m/${d.moduleId}/qcm?mode=review` : `/m/${d.moduleId}/cartes`}
                      className="btn btn-primary shrink-0 !px-3 !py-1.5 text-xs"
                    >
                      Réviser <ArrowRight size={13} />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {weak.length > 0 && (
            <div className={cn('card min-w-0 space-y-3 p-4 sm:p-5', due === 0 && 'lg:col-span-2')}>
              <div className="min-w-0">
                <h2 className="font-display text-base font-extrabold sm:text-lg">À renforcer en priorité</h2>
                <p className="truncate text-xs font-bold text-muted">Chapitres les plus fragiles en QCM</p>
              </div>
              <ul className="space-y-2">
                {weak.map((w) => (
                  <li key={`${w.moduleId}:${w.chapterId}`} className="min-w-0">
                    <Link
                      to={`/m/${w.moduleId}/qcm?chap=${encodeURIComponent(w.chapterId)}`}
                      className="flex min-w-0 items-center gap-3 rounded-2xl border border-line/70 bg-card p-3 transition hover:border-brand/50"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-extrabold">{w.chapterTitle}</div>
                        <div className="truncate text-[11px] font-bold text-muted">{w.moduleTitle}</div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line/60">
                          <div
                            className="h-full rounded-full bg-bad"
                            style={{ width: `${Math.max(6, Math.round(w.mastery * 100))}%` }}
                          />
                        </div>
                      </div>
                      <span className="shrink-0 text-xs font-extrabold text-bad">{Math.round(w.mastery * 100)} %</span>
                      <ArrowRight size={14} className="shrink-0 text-muted" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* ==================== MES MODULES ==================== */}
      <section>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="h-display flex items-center gap-2 text-xl sm:text-2xl">
            <Folder size={20} className="shrink-0 text-brand" />
            <span>Mes modules</span>
          </h2>
          <Link to="/modules" className="shrink-0 text-xs font-extrabold text-brand underline">
            Tout voir
          </Link>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2">
          {modules.map((m) => {
            const ratio = moduleRatio(state, m);
            return (
              <Link
                key={m.id}
                to={`/m/${m.id}`}
                className="card group flex h-full min-w-0 flex-col justify-between gap-3.5 overflow-hidden p-4 transition hover:-translate-y-0.5 hover:shadow-pop"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <div
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm transition-transform group-hover:scale-105"
                    style={{ background: m.color }}
                  >
                    <Mascot mood="idle" size={42} color={m.color} animate={false} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="whitespace-nowrap rounded-full bg-soft px-2 py-0.5 text-[10px] font-extrabold uppercase text-brand">
                        {m.level}
                      </span>
                      <span className="whitespace-nowrap text-[11px] font-bold text-muted">
                        {m.chapters.length} chapitres
                      </span>
                    </div>
                    <h3 className="h-display mt-1 truncate text-lg leading-snug text-ink">{m.title}</h3>
                  </div>
                </div>

                <div className="flex min-w-0 items-center gap-3">
                  <Bar value={ratio} color={m.color} h={8} className="min-w-0 flex-1" />
                  <span className="shrink-0 whitespace-nowrap font-display text-xs font-extrabold text-ink sm:text-sm">
                    {Math.round(ratio * 100)} %
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ==================== ACCÈS RAPIDES (FORMATIONS + BATTLE) ==================== */}
      <section className={cn('grid gap-3.5', inBattle ? 'sm:grid-cols-2' : 'grid-cols-1')}>
        <Link
          to="/formations"
          className="card flex h-full min-w-0 items-center justify-between gap-3 border-2 border-brand/20 bg-gradient-to-r from-card via-card to-soft/40 p-4 transition hover:-translate-y-0.5 hover:shadow-pop"
        >
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand text-white shadow-btn-brand">
              <GraduationHat size={21} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="truncate font-display text-base font-extrabold text-ink">
                Formations coachées
              </div>
              <div className="truncate text-xs font-bold text-muted">
                Terminal, Git & SQL pas à pas
              </div>
            </div>
          </div>
          <ArrowRight size={18} className="shrink-0 text-brand" />
        </Link>

        {inBattle && (
          <Link
            to="/actu"
            className="card flex h-full min-w-0 items-center justify-between gap-3 p-4 transition hover:-translate-y-0.5 hover:shadow-pop"
          >
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand text-white shadow-btn-brand">
                <Crown size={21} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate font-display text-base font-extrabold text-ink">
                  Battle AIP vs ARI
                </div>
                <div className="truncate text-xs font-bold text-muted">
                  Duel hebdo · Vote pour ta filière
                </div>
              </div>
            </div>
            <ArrowRight size={18} className="shrink-0 text-brand" />
          </Link>
        )}
      </section>

      {/* ==================== DERNIÈRE ACTIVITÉ ==================== */}
      {last && (
        <section className="card flex min-w-0 flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs font-bold sm:text-sm">
          <div className="flex min-w-0 items-center gap-2">
            <Sparkles size={16} className="shrink-0 text-brand" />
            <span className="truncate text-ink">
              {last.label} · <b>{fmtScore(last.score)}/{fmtScore(last.max)}</b>
            </span>
          </div>
          <span className="shrink-0 text-muted">
            {fmtDate(last.at)} · <b className="text-good">+{last.xp} XP</b>
          </span>
        </section>
      )}
      <PartnerSlot placement="accueil" />
    </div>
  );
}
