import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Crown,
  Folder,
  GraduationHat,
  Newspaper,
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
import { fmtDate, fmtNum, fmtScore } from '@/lib/utils';
import { useAuth } from '@/state/AuthContext';
import { useStore } from '@/state/Store';
import { useTheme } from '@/state/Theme';
import { Mascot } from '@/components/Mascot';
import { CrossedSwordsIcon, FlameBadgeIcon, FourPointStar, PartyPopperIcon, TrophyBadgeIcon } from '@/components/Decor';
import { cn } from '@/lib/utils';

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
  const weak = weakChapters(state, modules);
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
    <div className="space-y-6">
      {/* ==================== HERO BOLD COLOR-BLOCK + MASCOTTE ==================== */}
      <section className="relative overflow-hidden rounded-4xl bg-brand p-6 text-white shadow-pop sm:p-8">
        <FourPointStar size={28} color="rgb(255 255 255 / 0.22)" className="absolute right-8 top-6" />
        <FourPointStar size={18} color="rgb(255 255 255 / 0.18)" className="absolute left-6 bottom-6" />

        <div className="relative z-10 grid items-center gap-5 sm:grid-cols-[auto_1fr]">
          <div className="mx-auto flex flex-col items-center sm:mx-0">
            <Mascot mood="happy" graduationCap size={145} />
          </div>

          <div className="text-center sm:text-left">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/20 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-white backdrop-blur-sm">
              <GraduationHat size={15} />
              <span>
                {classe} · Niveau {lp.level} ({tier.name})
              </span>
            </div>

            <h1 className="h-display mt-2.5 text-3xl leading-tight sm:text-4xl">
              Salut {displayName} ! Prêt à relever le défi ?
            </h1>

            <p className="mt-1 text-sm font-bold text-white/90">
              {fmtNum(lp.current)} / {fmtNum(lp.needed)} XP vers le niveau {lp.level + 1}
              {nt && (
                <>
                  {' '}
                  · prochain palier : <b className="text-white">{nt.name}</b> (niv. {nt.min})
                </>
              )}
            </p>

            {/* Barre d'XP contrastée sur aplat de marque */}
            <div className="mx-auto mt-3 h-3 w-full max-w-md overflow-hidden rounded-full bg-black/20 sm:mx-0">
              <div
                className="h-full rounded-full bg-gold transition-all duration-500"
                style={{ width: `${Math.max(8, lp.ratio * 100)}%` }}
              />
            </div>

            {nc && resume && (
              <div className="mt-5 flex flex-wrap justify-center gap-2.5 sm:justify-start">
                <Link
                  to={`/m/${resume.id}/lire/${nc.id}`}
                  className={cn(
                    'btn btn-lg max-w-full whitespace-normal px-5 py-3 text-center text-sm sm:px-7 sm:py-3.5 sm:text-base',
                    theme === 'violet'
                      ? 'btn-primary'
                      : 'bg-white text-slate-900 shadow-[0_4px_0_0_rgba(0,0,0,0.18)] hover:brightness-95',
                  )}
                >
                  <span className="line-clamp-2">
                    {(state.chaptersRead[resume.id]?.length ?? 0) > 0 ? 'Reprendre' : 'Commencer'} :{' '}
                    {nc.title}
                  </span>
                  <ArrowRight size={18} className="shrink-0" />
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ==================== POUR BIEN DÉMARRER (nouveaux utilisateurs) ==================== */}
      {showStart && (
        <section className="card border-2 border-brand/25 p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="h-display text-xl">Pour bien démarrer</h2>
            <span className="text-xs font-extrabold text-muted">
              {firstSteps.filter((x) => x.done).length}/{firstSteps.length}
            </span>
          </div>
          <ol className="grid gap-2.5 sm:grid-cols-3">
            {firstSteps.map((x, i) => (
              <li key={x.label}>
                <Link
                  to={x.to}
                  className={cn(
                    'flex items-center gap-3 rounded-2xl border p-3.5 transition hover:-translate-y-0.5 hover:shadow-card',
                    x.done ? 'border-good/40 bg-good/10' : 'border-line/70 bg-card',
                  )}
                >
                  <span
                    className={cn(
                      'flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-display text-sm font-extrabold',
                      x.done ? 'bg-good text-white' : 'bg-soft text-brand',
                    )}
                  >
                    {x.done ? '✓' : i + 1}
                  </span>
                  <span className={cn('text-sm font-extrabold', x.done && 'text-muted line-through')}>{x.label}</span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* ==================== À RÉVISER AUJOURD'HUI (répétition espacée, tous modules) ==================== */}
      {due > 0 && (
        <section className="card space-y-3 border-2 border-brand/25 bg-soft/60 p-5">
          <div className="flex items-center gap-3">
            <FlameBadgeIcon size={28} />
            <div>
              <div className="font-display text-lg font-extrabold">
                {due} élément{due > 1 ? 's' : ''} à réviser aujourd’hui
              </div>
              <div className="text-xs font-bold text-muted">
                Chaque question revient juste avant que tu l’oublies : plus tu la réussis, plus elle s’espace.
              </div>
            </div>
          </div>
          <ul className="grid gap-2 sm:grid-cols-2">
            {dueMods.map((d) => (
              <li key={d.moduleId} className="flex items-center justify-between gap-3 rounded-2xl border border-line/70 bg-card p-3">
                <div className="min-w-0">
                  <div className="truncate font-display text-sm font-extrabold">{d.title}</div>
                  <div className="text-[11px] font-bold text-muted">
                    {d.questions > 0 && `${d.questions} question${d.questions > 1 ? 's' : ''}`}
                    {d.questions > 0 && d.cards > 0 && ' · '}
                    {d.cards > 0 && `${d.cards} carte${d.cards > 1 ? 's' : ''}`}
                  </div>
                </div>
                <Link
                  to={d.questions > 0 ? `/m/${d.moduleId}/qcm?mode=review` : `/m/${d.moduleId}/cartes`}
                  className="btn btn-primary !px-3 !py-1.5 text-xs"
                >
                  Réviser <ArrowRight size={14} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ==================== CHAPITRES À RENFORCER (maîtrise estimée) ==================== */}
      {weak.length > 0 && (
        <section className="card space-y-3 p-5">
          <div>
            <h2 className="font-display text-lg font-extrabold">Chapitres à renforcer</h2>
            <p className="text-xs font-bold text-muted">D’après tes réponses aux QCM : voilà où tu perds le plus de points.</p>
          </div>
          <ul className="space-y-2">
            {weak.map((w) => (
              <li key={`${w.moduleId}:${w.chapterId}`}>
                <Link
                  to={`/m/${w.moduleId}/qcm?chap=${encodeURIComponent(w.chapterId)}`}
                  className="flex items-center gap-3 rounded-2xl border border-line/70 bg-card p-3 transition hover:border-brand/50"
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-extrabold">{w.chapterTitle}</div>
                    <div className="truncate text-[11px] font-bold text-muted">{w.moduleTitle}</div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line/60">
                      <div className="h-full rounded-full bg-bad" style={{ width: `${Math.max(6, Math.round(w.mastery * 100))}%` }} />
                    </div>
                  </div>
                  <span className="shrink-0 text-xs font-extrabold text-bad">{Math.round(w.mastery * 100)} %</span>
                  <ArrowRight size={14} className="shrink-0 text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ==================== TUILES DE GAMIFICATION (Séries, XP, Objectif, Classement) ==================== */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="card flex items-center gap-3.5 p-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-soft">
            <FlameBadgeIcon size={28} />
          </span>
          <div>
            <div className="text-xs font-extrabold uppercase tracking-wide text-muted">Série</div>
            <div className="h-display text-2xl leading-tight">{state.streak} j</div>
            <div className="text-[11px] font-bold text-muted">Record : {state.bestStreak} j</div>
          </div>
        </div>

        <div className="card flex items-center gap-3.5 p-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-soft text-brand">
            <Star size={26} />
          </span>
          <div>
            <div className="text-xs font-extrabold uppercase tracking-wide text-muted">XP Total</div>
            <div className="h-display text-2xl leading-tight">{fmtNum(state.xp)}</div>
            <div className="text-[11px] font-bold text-muted">Puissance {tier.name}</div>
          </div>
        </div>

        <div className="card flex items-center gap-3.5 p-4">
          <Ring value={goalRatio} size={50} stroke={6} color="rgb(var(--good))">
            <Tasks size={18} className="text-good" />
          </Ring>
          <div>
            <div className="text-xs font-extrabold uppercase tracking-wide text-muted">
              Objectif du jour
            </div>
            <div className="h-display text-xl leading-tight">
              {state.daily.xp} / {state.dailyGoal} XP
            </div>
            <div className="flex items-center gap-1 text-[11px] font-bold text-muted">
              {goalRatio >= 1 ? (
                <>
                  <span>Atteint !</span>
                  <PartyPopperIcon size={14} />
                </>
              ) : (
                <span>Bonus +{XP.dailyBonus} XP</span>
              )}
            </div>
          </div>
        </div>

        <Link
          to="/classement"
          className="card flex items-center gap-3.5 p-4 transition hover:-translate-y-0.5 hover:shadow-pop"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-soft">
            <TrophyBadgeIcon size={28} />
          </span>
          <div>
            <div className="text-xs font-extrabold uppercase tracking-wide text-muted">
              Classement
            </div>
            <div className="h-display text-2xl leading-tight">Classe {classe}</div>
            <div className="text-[11px] font-bold text-brand">Voir ma place →</div>
          </div>
        </Link>
      </section>

      {/* ==================== MES MODULES UNIVERSITAIRES ==================== */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="h-display flex items-center gap-2 text-2xl">
            <Folder size={22} className="text-brand" />
            <span>Mes modules</span>
          </h2>
          <Link to="/modules" className="text-xs font-extrabold text-brand underline">
            Tout voir
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {modules.map((m) => {
            const ratio = moduleRatio(state, m);
            return (
              <Link
                key={m.id}
                to={`/m/${m.id}`}
                className="card group relative overflow-hidden p-5 transition hover:-translate-y-1 hover:shadow-pop"
              >
                <div className="flex items-start gap-4">
                  <div
                    className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-3xl text-white shadow-sm transition-transform group-hover:scale-105"
                    style={{ background: m.color }}
                  >
                    <Mascot mood="idle" size={54} color={m.color} animate={false} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-soft px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-brand">
                        {m.level}
                      </span>
                      <span className="text-xs font-bold text-muted">
                        {m.chapters.length} chapitres
                      </span>
                    </div>
                    <h3 className="h-display mt-1 text-xl leading-snug text-ink">{m.title}</h3>
                    <p className="mt-0.5 line-clamp-2 text-xs font-semibold text-muted">
                      {m.description}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-3">
                  <Bar value={ratio} color={m.color} h={10} />
                  <span className="whitespace-nowrap font-display text-sm font-extrabold text-ink">
                    {Math.round(ratio * 100)} %
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ==================== DÉCOUVRIR ==================== */}
      <section className="grid gap-4 lg:grid-cols-2">
      {/* ==================== FORMATIONS COACHÉES ==================== */}
      <section className="card p-5 relative overflow-hidden bg-gradient-to-r from-card via-card to-soft/40 border-2 border-brand/20">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand text-white shadow-btn-brand">
              <GraduationHat size={24} />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-soft px-2.5 py-0.5 text-[11px] font-extrabold text-brand">
                  Formations coachées
                </span>
                <span className="text-xs font-bold text-muted">Terminal, SQL, code</span>
              </div>
              <h2 className="h-display mt-0.5 flex items-center gap-1.5 text-xl">
                <span>Formations interactives & coachées</span>
              </h2>
              <p className="text-xs font-bold text-muted">
                Apprends avec Nimbo pas à pas, pratique sur terminal et SQL, et partage tes formations.
              </p>
            </div>
          </div>
          <Link to="/formations" className="btn btn-primary">
            <span>Voir les formations</span> <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      {/* ==================== BANNIÈRE BATTLE DE LA SEMAINE (AIP vs ARI) ==================== */}
      {inBattle && (
        <section className="card overflow-hidden p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand text-white shadow-btn-brand">
                <Crown size={24} />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-soft px-2.5 py-0.5 text-[11px] font-extrabold text-brand">
                    Battle de la semaine
                  </span>
                  <span className="text-xs font-bold text-muted">En direct</span>
                </div>
                <h2 className="h-display mt-0.5 flex items-center gap-1.5 text-xl">
                  <span>Duel des filières : AIP vs ARI</span>
                  <CrossedSwordsIcon size={20} className="text-brand" />
                </h2>
                <p className="text-xs font-bold text-muted">
                  Vote pour ta filière et gagne des XP pour hisser ton camp sur la 1re marche !
                </p>
              </div>
            </div>
            <Link to="/actu" className="btn btn-primary">
              <Newspaper size={18} /> Participer au duel
            </Link>
          </div>
        </section>
      )}

      </section>

      {/* ==================== DERNIÈRE ACTIVITÉ ==================== */}
      {last && (
        <section className="card p-5">
          <h2 className="mb-2 flex items-center gap-2 font-display text-lg font-extrabold">
            <Sparkles size={19} className="text-brand" /> Dernière activité
          </h2>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-bold">
            <span>
              {last.label} ·{' '}
              <b className="text-ink">
                {fmtScore(last.score)}/{fmtScore(last.max)}
              </b>
            </span>
            <span className="text-muted">
              {fmtDate(last.at)} · <b className="text-good">+{last.xp} XP</b>
            </span>
          </div>
        </section>
      )}
    </div>
  );
}
