import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Card,
  Check,
  Clock,
  Folder,
  Paper,
  Play,
  Sparkles,
  Tasks,
} from '@getpapillon/papicons';
import { Bar } from '@/components/ui';
import { getModule, loadFormations, loadQuests } from '@/lib/content';
import { HoodedFigure } from '@/components/quest/HoodedFigure';
import { QuestEncounter } from '@/components/quest/QuestEncounter';
import FormationShowcase from '@/components/FormationShowcase';
import { useEffect, useState } from 'react';
import type { Formation, Quest } from '@/lib/types';
import { dueCardIds, dueQuestionIds } from '@/lib/progress';
import { chapterAccuracy, moduleRatio, nextChapter } from '@/lib/stats';
import { useStore } from '@/state/Store';
import { Mascot } from '@/components/Mascot';
import { cn } from '@/lib/utils';
import { renderWithAnimatedEmojis } from '@/components/AnimatedEmoji';
import { formationUpdateKey, markUpdateSeen, moduleUpdateKey } from '@/lib/novelty';
import { fetchModuleRatings, RatingBadge, ratingKey, RatingSummary } from '@/components/StarRating';

export default function ModulePage() {
  const { moduleId } = useParams();
  const m = getModule(moduleId);
  const { state } = useStore();
  const [params, setParams] = useSearchParams();
  const [formations, setFormations] = useState<Formation[]>([]);
  const [quests, setQuests] = useState<Quest[]>([]);
  const [ratings, setRatings] = useState<RatingSummary>({});
  useEffect(() => {
    if (!moduleId) return;
    let alive = true;
    loadFormations(moduleId).then((x) => alive && x.length && setFormations(x)).catch(() => undefined);
    return () => { alive = false; };
  }, [moduleId]);
  useEffect(() => {
    if (!moduleId) return;
    let alive = true;
    loadQuests(moduleId).then((x) => alive && setQuests(x)).catch(() => undefined);
    return () => { alive = false; };
  }, [moduleId]);
  useEffect(() => {
    if (!moduleId) return;
    let alive = true;
    fetchModuleRatings(moduleId).then((x) => alive && setRatings(x));
    return () => { alive = false; };
  }, [moduleId]);
  useEffect(() => {
    if (!m) return;
    markUpdateSeen(moduleUpdateKey(m.id), m.updatedAt);
    for (const f of formations) markUpdateSeen(formationUpdateKey(m.id, f.id), f.updatedAt);
  }, [m, formations]);
  if (!m) return <Navigate to="/modules" replace />;
  const read = new Set(state.chaptersRead[m.id] ?? []);
  const nc = nextChapter(state, m);
  const dueQ = dueQuestionIds(state, m.id).length;
  const dueC = dueCardIds(state, m.id).length;

  const modes = [
    m.features.quiz && {
      to: `/m/${m.id}/qcm`,
      icon: Tasks,
      title: 'QCM',
      text: 'Entraîne-toi par chapitre et par difficulté.',
      badge: dueQ ? `${dueQ} à réviser` : undefined,
    },
    m.features.blitz && {
      to: `/m/${m.id}/eclair`,
      icon: Sparkles,
      title: 'Défi éclair',
      text: '90 secondes, 3 vies : combien de points ?',
    },
    m.features.exams && {
      to: `/m/${m.id}/epreuves`,
      icon: Paper,
      title: 'Épreuves',
      text: 'Sujets complets au format examen, avec corrigé.',
    },
    m.features.flashcards && {
      to: `/m/${m.id}/cartes`,
      icon: Card,
      title: 'Cartes mémoire',
      text: 'Définitions et formules clés à retenir.',
      badge: dueC ? `${dueC} à revoir` : undefined,
    },
  ].filter(Boolean) as {
    to: string;
    icon: typeof Sparkles;
    title: string;
    text: string;
    badge?: string;
  }[];

  const tabs = [
    { id: 'cours', label: 'Cours', count: m.chapters.length },
    { id: 'entrainement', label: "S'entraîner", count: dueQ + dueC || undefined },
    ...(formations.length > 0 ? [{ id: 'formations', label: 'Formations', count: formations.length }] : []),
    ...(quests.length > 0 ? [{ id: 'quetes', label: 'Quêtes', count: quests.length }] : []),
  ];
  const wanted = params.get('tab') ?? 'cours';
  const tab = tabs.some((t) => t.id === wanted) ? wanted : 'cours';

  return (
    <div className="space-y-6">
      {/* Bannière Hero du Module */}
      <section className="card relative overflow-hidden p-4 sm:p-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between md:gap-6">
          <div className="flex min-w-0 flex-1 items-start gap-3.5 sm:items-center sm:gap-5">
            <div
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl shadow-sm sm:h-24 sm:w-24 sm:rounded-3xl"
              style={{ background: m.color + '26' }}
            >
              <Mascot mood="happy" graduationCap size={72} color={m.color} animate={false} className="h-14 w-14 sm:h-20 sm:w-20" />
            </div>

            <div className="min-w-0 flex-1">
              <span className="inline-flex items-center whitespace-nowrap rounded-full bg-soft px-3 py-0.5 text-xs font-extrabold text-brand">
                {m.level} · ~{m.estimatedHours} h
              </span>
              <h1 className="h-display mt-1.5 text-2xl leading-tight sm:text-3xl lg:text-4xl">
                {renderWithAnimatedEmojis(m.title)}
              </h1>
              <p className="mt-0.5 text-sm font-semibold text-muted sm:text-base">
                {renderWithAnimatedEmojis(m.subtitle)}
              </p>
              <div className="mt-3 flex items-center gap-3">
                <Bar value={moduleRatio(state, m)} color={m.color} h={10} className="max-w-xs flex-1" />
                <span className="shrink-0 whitespace-nowrap font-display text-xs font-extrabold text-ink sm:text-sm">
                  {read.size}/{m.chapters.length} chapitres
                </span>
              </div>
            </div>
          </div>

          {nc && (
            <Link to={`/m/${m.id}/lire/${nc.id}`} className="btn btn-primary btn-lg w-full shrink-0 md:w-auto">
              <Play size={18} />
              <span>{read.size ? 'Reprendre' : 'Commencer'}</span>
            </Link>
          )}
        </div>
        <p className="mt-4 max-w-3xl text-sm font-semibold text-muted">{renderWithAnimatedEmojis(m.description)}</p>
      </section>

      <div
        role="tablist"
        aria-label="Sections du module"
        className="no-scrollbar sticky top-[3.6rem] z-20 -mx-1 flex gap-1.5 overflow-x-auto rounded-2xl border border-line/70 bg-card/95 p-1.5 shadow-card backdrop-blur-md sm:top-[3.75rem]"
      >
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setParams(t.id === 'cours' ? {} : { tab: t.id }, { replace: true })}
            className={cn(
              'flex shrink-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 font-display text-xs font-extrabold transition sm:gap-2 sm:px-4 sm:text-sm',
              tab === t.id ? 'bg-brand text-white shadow-btn-brand' : 'text-muted hover:bg-soft hover:text-ink',
            )}
          >
            {t.label}
            {t.count ? (
              <span className={cn('rounded-full px-1.5 text-[10px] sm:text-[11px]', tab === t.id ? 'bg-white/25' : 'bg-soft text-brand')}>
                {t.count}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      {tab === 'formations' && formations.length > 0 && <FormationShowcase module={m} formations={formations} />}

      {tab === 'quetes' && quests.length > 0 && (
        <section className="card flex flex-wrap items-center gap-5 overflow-hidden p-6 sm:p-8" style={{ background: 'linear-gradient(160deg,#0a0620,#1b0942)' }}>
          <HoodedFigure size={110} />
          <div className="min-w-0 flex-1 text-white">
            <h2 className="h-display text-2xl">Missions secrètes</h2>
            <p className="mt-1 max-w-xl text-sm font-semibold text-white/80">
              {m.id === 'asi'
                ? 'Un contact anonyme te confie des missions de terrain : audit de SI, optimisation BPMN, cahier des charges PlantUML, crise de planning Scrum et sauvetage de dépôts Git en console.'
                : m.id === 'linux-admin'
                  ? 'Un contact anonyme te confie des interventions système réelles : comptes, droits, processus, sauvegardes et dépannage directement dans un terminal Linux.'
                  : m.id === 'reseaux-avances'
                    ? 'Un contact anonyme te confie des déploiements et diagnostics réseau : adressage VLSM, VLAN, routage OSPF, ACL et analyse de trames.'
                    : m.id === 'bdd-oracle'
                      ? 'Un contact anonyme te confie des situations réelles d’administrateur de bases de données : incidents, corrections en production, objets stockés. Tu travailles dans une vraie console SQL.'
                      : 'Un contact anonyme te confie des missions pratiques inspirées de situations réelles pour mettre tes connaissances à l’épreuve.'}
            </p>
            <p className="mt-2 text-sm font-extrabold text-white/90">
              {(state.quests?.[m.id] ?? []).length}/{quests.length} missions accomplies
            </p>
            <Link to={`/m/${m.id}/quetes`} className="btn btn-primary mt-3 inline-flex">Voir les missions</Link>
          </div>
        </section>
      )}

      {/* Modes d'entraînement gamifiés */}
      {tab === 'entrainement' && (
      <section className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {modes.map((x) => (
          <Link
            key={x.to}
            to={x.to}
            className="card group relative p-5 transition hover:-translate-y-1 hover:shadow-pop"
          >
            {x.badge && (
              <span className="chip absolute right-3.5 top-3.5 bg-gold/25 text-ink">
                {x.badge}
              </span>
            )}
            <span
              className="flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-sm transition-transform group-hover:scale-105"
              style={{ background: m.color }}
            >
              <x.icon size={24} />
            </span>
            <h3 className="h-display mt-3.5 text-xl">{x.title}</h3>
            <p className="mt-0.5 text-xs font-semibold text-muted">{x.text}</p>
          </Link>
        ))}
      </section>
      )}

      {/* Parcours de chapitres */}
      {tab === 'cours' && (
      <section>
        <h2 className="h-display mb-4 flex items-center gap-2 text-2xl">
          <Folder size={24} className="text-brand" />
          <span>Parcours du cours</span>
        </h2>

        <div className="space-y-6">
          {m.parts.map((p) => (
            <div key={p.id}>
              <h3 className="mb-2.5 text-xs font-extrabold uppercase tracking-wider text-brand">
                {renderWithAnimatedEmojis(p.title)}
              </h3>
              <div className="grid gap-2.5">
                {p.chapters.map((cid) => {
                  const c = m.chapters.find((x) => x.id === cid);
                  if (!c) return null;
                  const done = read.has(c.id);
                  const acc = chapterAccuracy(state, m.id, c.id);
                  return (
                    <Link
                      key={c.id}
                      to={`/m/${m.id}/lire/${c.id}`}
                      className="card flex items-center gap-4 p-4 transition hover:-translate-y-0.5 hover:border-brand hover:shadow-pop"
                    >
                      <span
                        className={cn(
                          'flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl font-display text-base font-extrabold shadow-sm',
                          done ? 'bg-good text-white' : 'bg-soft text-brand',
                        )}
                      >
                        {done ? <Check size={20} /> : c.number}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="font-display text-base font-extrabold text-ink">
                          {renderWithAnimatedEmojis(c.title)}
                        </div>
                        <div className="line-clamp-1 text-xs font-semibold text-muted">
                          {c.summary}
                        </div>
                      </div>

                      <div className="hidden shrink-0 text-right text-xs font-bold text-muted sm:block">
                        <div className="flex items-center justify-end gap-1">
                          <Clock size={13} /> {c.minutes} min
                        </div>
                        {acc !== null && (
                          <div className="font-extrabold text-brand">
                            QCM : {Math.round(acc * 100)} %
                          </div>
                        )}
                        <RatingBadge entry={ratings[ratingKey('chapter', c.id)]} className="mt-0.5 justify-end" />
                      </div>
                      <ArrowRight size={16} className="shrink-0 text-muted" />
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>
      )}
      {quests.length > 0 && <QuestEncounter moduleId={m.id} />}
    </div>
  );
}
