/**
 * Logique de progression : fonctions pures (état -> nouvel état + résumé).
 * Facile à tester et indépendante du stockage (local ou Supabase).
 */
import { BADGES, Ctx, XP, evaluateBadges, levelFromXp } from './gamification';
import type { AnneeId, Attempt, AttemptKind, BackendThemeId, FiliereId, Formation, ReviewItem, StudySprint, Summary, UserState, XpLine, Quest } from './types';
import { addDays, diffDays, todayKey, uid } from './utils';
import { makeSprintPlan } from './studySprints';

/** 1, 2 ou 3 ; toute autre valeur (ou absence) = 3ᵉ année, pour les comptes existants. */
export { normalizeAnneeValue as normalizeAnnee } from './cursus';

export function normalizeFiliere(value: unknown): FiliereId | null {
  if (typeof value !== 'string') return null;
  const upper = value.trim().toUpperCase();
  return upper === 'ARI' || upper === 'AIP' ? upper : null;
}

export function themeForFiliere(filiere: FiliereId | null | undefined): BackendThemeId {
  return filiere === 'AIP' ? 'violet' : 'ciel';
}

export function defaultState(): UserState {
  return {
    v: 1, filiere: null, theme: 'ciel', xp: 0, streak: 0, bestStreak: 0, lastActive: null,
    daily: { date: todayKey(), xp: 0 }, dailyGoal: XP.dailyGoal,
    chaptersRead: {}, formations: {}, quests: {}, studySprints: {}, archivedModules: {}, attempts: [], badges: {}, review: {}, chapterStats: {}, examBest: {},
    counters: { quizzes: 0, perfectQuizzes: 0, blitzBest: 0, maxCombo: 0, cardsKnown: 0, exams: 0, formations: 0, quests: 0 },
    characterId: null,
  };
}

export function normalizeState(raw: unknown): UserState {
  const d = defaultState();
  if (!raw || typeof raw !== 'object') return d;
  const r = raw as Partial<UserState>;
  const filiere = normalizeFiliere(r.filiere);
  return {
    ...d, ...r,
    filiere,
    theme: themeForFiliere(filiere),
    daily: { ...d.daily, ...(r.daily ?? {}) },
    counters: { ...d.counters, ...(r.counters ?? {}) },
    chaptersRead: r.chaptersRead ?? {}, formations: r.formations ?? {}, quests: r.quests ?? {}, attempts: r.attempts ?? [], badges: r.badges ?? {},
    review: r.review ?? {}, chapterStats: r.chapterStats ?? {}, examBest: r.examBest ?? {},
    studySprints: r.studySprints && typeof r.studySprints === 'object' && !Array.isArray(r.studySprints) ? r.studySprints : {},
    archivedModules: r.archivedModules && typeof r.archivedModules === 'object' && !Array.isArray(r.archivedModules) ? r.archivedModules : {},
    characterId: r.characterId ?? null,
  };
}

export function applySetFiliere(s: UserState, filiere: FiliereId): { state: UserState; summary: Summary | null } {
  const normalized = normalizeFiliere(filiere) ?? 'ARI';
  return {
    state: {
      ...s,
      filiere: normalized,
      theme: themeForFiliere(normalized),
    },
    summary: null,
  };
}

// Palier à atteindre, jamais « dépensé » : équiper un personnage ne retire aucune XP (voir lib/characters.ts).
export function applySetCharacter(s: UserState, characterId: string): { state: UserState; summary: Summary | null } {
  return { state: { ...s, characterId }, summary: null };
}

function validDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function applyStartStudySprint(
  s: UserState,
  ctx: Ctx,
  moduleId: string,
  startDate: string,
  endDate: string,
  timeZone: string,
): { state: UserState; summary: Summary | null } {
  const module = ctx.modules.find((item) => item.id === moduleId);
  if (!module) throw new Error('Module introuvable.');
  if (s.archivedModules[moduleId]) throw new Error('Restaure ce module avant de créer un sprint.');
  if (!validDateKey(startDate) || !validDateKey(endDate) || endDate < startDate) {
    throw new Error('La date de fin doit être aujourd’hui ou ultérieure.');
  }
  const days = (Date.parse(`${endDate}T00:00:00Z`) - Date.parse(`${startDate}T00:00:00Z`)) / 86_400_000;
  if (days > 365) throw new Error('Un sprint ne peut pas dépasser un an.');
  try {
    new Intl.DateTimeFormat('fr-FR', { timeZone });
  } catch {
    throw new Error('Fuseau horaire invalide.');
  }
  const now = new Date().toISOString();
  const sprints = { ...s.studySprints };
  const otherActive = Object.values(sprints).find((sprint) => sprint.status === 'active' && sprint.moduleId !== moduleId);
  if (otherActive) sprints[otherActive.moduleId] = { ...otherActive, status: 'cancelled', cancelledAt: now };
  const sprint: StudySprint = {
    moduleId,
    startDate,
    endDate,
    timeZone,
    plan: makeSprintPlan(module.chapters, s.chaptersRead[moduleId] ?? [], startDate, endDate),
    status: 'active',
    createdAt: now,
  };
  return { state: { ...s, studySprints: { ...sprints, [moduleId]: sprint } }, summary: null };
}

export function applyCompleteStudySprint(s: UserState, moduleId: string): { state: UserState; summary: Summary | null } {
  const sprint = s.studySprints[moduleId];
  if (!sprint || sprint.status !== 'active') throw new Error('Aucun sprint actif pour ce module.');
  return {
    state: {
      ...s,
      studySprints: { ...s.studySprints, [moduleId]: { ...sprint, status: 'completed', completedAt: new Date().toISOString() } },
      archivedModules: { ...s.archivedModules, [moduleId]: new Date().toISOString() },
    },
    summary: null,
  };
}

export function applyRestoreModule(s: UserState, ctx: Ctx, moduleId: string): { state: UserState; summary: Summary | null } {
  if (!ctx.modules.some((module) => module.id === moduleId)) throw new Error('Module introuvable.');
  const archivedModules = { ...s.archivedModules };
  delete archivedModules[moduleId];
  return { state: { ...s, archivedModules }, summary: null };
}

export function isFresh(s: UserState): boolean {
  return s.xp === 0 && s.attempts.length === 0 && Object.keys(s.chaptersRead).length === 0;
}

/** Ajoute de l'XP, met à jour la série (streak) et l'objectif du jour. */
function touch(s: UserState, xp: number): { state: UserState; levelUp: boolean; prevLevel: number; newLevel: number; goalReached: boolean } {
  const today = todayKey();
  let streak = s.streak;
  if (s.lastActive !== today) {
    streak = s.lastActive && diffDays(s.lastActive, today) === 1 ? s.streak + 1 : 1;
  }
  const daily = s.daily.date === today ? { ...s.daily } : { date: today, xp: 0 };
  const before = daily.xp;
  daily.xp += xp;
  const goalReached = before < s.dailyGoal && daily.xp >= s.dailyGoal;
  const total = s.xp + xp + (goalReached ? XP.dailyBonus : 0);
  if (goalReached) daily.xp += XP.dailyBonus;
  const prevLevel = levelFromXp(s.xp);
  const newLevel = levelFromXp(total);
  return {
    state: { ...s, xp: total, streak, bestStreak: Math.max(s.bestStreak, streak), lastActive: today, daily },
    levelUp: newLevel > prevLevel, prevLevel, newLevel, goalReached,
  };
}

function withBadges(s: UserState, ctx: Ctx, lines: XpLine[]): { state: UserState; newBadges: string[]; extra: number } {
  let state = s;
  const all: string[] = [];
  // plusieurs passes : un badge peut en débloquer un autre (niveau)
  for (let i = 0; i < 3; i++) {
    const ids = evaluateBadges(state, ctx);
    if (!ids.length) break;
    const now = new Date().toISOString();
    const badges = { ...state.badges };
    ids.forEach((id) => (badges[id] = now));
    state = { ...state, badges, xp: state.xp + ids.length * XP.badge, daily: { ...state.daily, xp: state.daily.xp + ids.length * XP.badge } };
    all.push(...ids);
  }
  if (all.length) lines.push({ label: `${all.length} badge${all.length > 1 ? 's' : ''} débloqué${all.length > 1 ? 's' : ''}`, xp: all.length * XP.badge });
  return { state, newBadges: all, extra: all.length * XP.badge };
}

function pushAttempt(s: UserState, a: Omit<Attempt, 'id' | 'at'>): UserState {
  const att: Attempt = { id: uid(), at: new Date().toISOString(), ...a };
  return { ...s, attempts: [...s.attempts, att].slice(-300) };
}

function finish(s0: UserState, ctx: Ctx, base: Omit<Summary, 'xp' | 'lines' | 'levelUp' | 'prevLevel' | 'newLevel' | 'newBadges'>, lines: XpLine[], gain: number) {
  const t = touch(s0, gain);
  if (t.goalReached) lines.push({ label: 'Objectif du jour atteint', xp: XP.dailyBonus });
  const prevLevel = levelFromXp(s0.xp);
  const b = withBadges(t.state, ctx, lines);
  const newLevel = levelFromXp(b.state.xp);
  const total = gain + (t.goalReached ? XP.dailyBonus : 0) + b.extra;
  const summary: Summary = { ...base, xp: total, lines, levelUp: newLevel > prevLevel, prevLevel, newLevel, newBadges: b.newBadges };
  return { state: b.state, summary };
}

// ---------- Répétition espacée adaptative (type SM-2) ----------
// Chaque élément garde un intervalle (ivl, en jours) et une « facilité » (ease) qui lui est propre :
// une question que tu rates souvent revient plus vite, une question facile s'espace plus vite.
// `box` (1..5) reste renseigné pour les anciens écrans et les statistiques admin.
export const BOX_DAYS: Record<number, number> = { 1: 1, 2: 3, 3: 7, 4: 14, 5: 30 };
const GRADUATE_DAYS = 60;
const boxOf = (ivl: number) => (ivl <= 1 ? 1 : ivl <= 3 ? 2 : ivl <= 7 ? 3 : ivl <= 14 ? 4 : 5);
function promote(it: ReviewItem, today: string): ReviewItem | null {
  const prev = it.ivl ?? BOX_DAYS[it.box] ?? 1;
  const ease = Math.min(3, (it.ease ?? 2.5) + 0.05);
  const ivl = prev <= 1 ? 3 : prev <= 3 ? 7 : Math.round(prev * ease);
  if (ivl >= GRADUATE_DAYS) return null; // maîtrisé : sort de la file
  return { box: boxOf(ivl), due: addDays(today, ivl), seen: it.seen + 1, ivl, ease, lapses: it.lapses ?? 0 };
}
const demote = (it: ReviewItem | undefined, today: string): ReviewItem => ({
  box: 1, due: addDays(today, 1), seen: (it?.seen ?? 0) + 1, ivl: 1,
  ease: Math.max(1.3, (it?.ease ?? 2.5) - 0.2), lapses: (it?.lapses ?? 0) + 1,
});

export const reviewKey = (moduleId: string, id: string) => `${moduleId}:${id}`;

export function dueQuestionIds(s: UserState, moduleId: string): string[] {
  const today = todayKey();
  return Object.entries(s.review)
    .filter(([k, v]) => k.startsWith(moduleId + ':') && !k.startsWith(moduleId + ':fc:') && v.due <= today)
    .map(([k]) => k.slice(moduleId.length + 1));
}
export function dueCardIds(s: UserState, moduleId: string): string[] {
  const today = todayKey();
  return Object.entries(s.review)
    .filter(([k, v]) => k.startsWith(moduleId + ':fc:') && v.due <= today)
    .map(([k]) => k.slice(moduleId.length + 4));
}
export function knownCardIds(s: UserState, moduleId: string): Set<string> {
  return new Set(Object.keys(s.review).filter((k) => k.startsWith(moduleId + ':fc:')).map((k) => k.slice(moduleId.length + 4)));
}

// ---------- Actions ----------
export function applyChapterRead(s: UserState, ctx: Ctx, moduleId: string, chapterId: string) {
  const list = s.chaptersRead[moduleId] ?? [];
  if (list.includes(chapterId)) return { state: s, summary: null as Summary | null };
  const next: UserState = { ...s, chaptersRead: { ...s.chaptersRead, [moduleId]: [...list, chapterId] } };
  const lines: XpLine[] = [{ label: 'Chapitre terminé', xp: XP.chapterRead }];
  const r = finish(next, ctx, { score: 1, max: 1 }, lines, XP.chapterRead);
  return { state: r.state, summary: r.summary };
}

export function applyFormationLesson(s: UserState, ctx: Ctx, f: Formation, lessonId: string) {
  const key = `${f.moduleId}:${f.id}`;
  const done = s.formations?.[key] ?? [];
  if (done.includes(lessonId) || !f.lessons.some((l) => l.id === lessonId)) return { state: s, summary: null as Summary | null };
  const nextDone = [...done, lessonId];
  const finished = f.lessons.every((l) => nextDone.includes(l.id));
  const lines: XpLine[] = [{ label: 'Leçon terminée', xp: XP.formationLesson }];
  let gain = XP.formationLesson;
  if (finished) { lines.push({ label: `Formation « ${f.title} » terminée`, xp: XP.formationDone }); gain += XP.formationDone; }
  const next: UserState = {
    ...s,
    formations: { ...(s.formations ?? {}), [key]: nextDone },
    counters: { ...s.counters, formations: (s.counters.formations ?? 0) + (finished ? 1 : 0) },
  };
  const r = finish(next, ctx, { score: nextDone.length, max: f.lessons.length }, lines, gain);
  return { state: r.state, summary: r.summary };
}

/** Mission (quête) terminée : récompense unique par mission. */
export function applyQuest(s: UserState, ctx: Ctx, q: Quest, total: number) {
  const done = s.quests?.[q.moduleId] ?? [];
  if (done.includes(q.id)) return { state: s, summary: null as Summary | null };
  const nextDone = [...done, q.id];
  const next: UserState = {
    ...s,
    quests: { ...(s.quests ?? {}), [q.moduleId]: nextDone },
    counters: { ...s.counters, quests: (s.counters.quests ?? 0) + 1 },
  };
  const lines: XpLine[] = [{ label: `Mission « ${q.title} » accomplie`, xp: XP.questDone }];
  const r = finish(next, ctx, { score: nextDone.length, max: total }, lines, XP.questDone);
  return { state: r.state, summary: r.summary };
}

export interface QuizInput {
  moduleId: string;
  kind: Extract<AttemptKind, 'qcm' | 'blitz' | 'review'>;
  label: string;
  results: { id: string; chapter: string; correct: boolean; answerIndex: number; elapsedSeconds: number }[];
  answerXp: number;
  maxCombo: number;
}
export function applyQuiz(s: UserState, ctx: Ctx, inp: QuizInput) {
  const today = todayKey();
  const total = inp.results.length;
  const ok = inp.results.filter((r) => r.correct).length;
  const perfect = total >= 5 && ok === total;
  const lines: XpLine[] = [];
  if (inp.answerXp > 0) lines.push({ label: `${ok} bonne${ok > 1 ? 's' : ''} réponse${ok > 1 ? 's' : ''}`, xp: inp.answerXp });
  let bonus = 0;
  if (inp.kind !== 'blitz') {
    if (perfect) { bonus = XP.perfectQuiz; lines.push({ label: 'Sans faute !', xp: bonus }); }
    else if (total >= 5 && ok / total >= 0.8) { bonus = XP.goodQuiz; lines.push({ label: 'Plus de 80 %', xp: bonus }); }
  }
  const review = { ...s.review };
  const stats = { ...s.chapterStats };
  for (const r of inp.results) {
    const k = reviewKey(inp.moduleId, r.id);
    const cur = review[k];
    if (r.correct) {
      if (cur) {
        const nx = promote(cur, today);
        if (nx) review[k] = nx; else delete review[k];
      }
    } else review[k] = demote(cur, today);
    const sk = `${inp.moduleId}:${r.chapter}`;
    const old = stats[sk] ?? { answered: 0, correct: 0 };
    stats[sk] = { answered: old.answered + 1, correct: old.correct + (r.correct ? 1 : 0) };
  }
  let next: UserState = {
    ...s, review, chapterStats: stats,
    counters: {
      ...s.counters,
      quizzes: s.counters.quizzes + (inp.kind === 'blitz' ? 0 : 1),
      perfectQuizzes: s.counters.perfectQuizzes + (perfect && inp.kind !== 'blitz' ? 1 : 0),
      blitzBest: inp.kind === 'blitz' ? Math.max(s.counters.blitzBest, ok) : s.counters.blitzBest,
      maxCombo: Math.max(s.counters.maxCombo, inp.maxCombo),
    },
  };
  const gain = inp.answerXp + bonus;
  next = pushAttempt(next, { moduleId: inp.moduleId, kind: inp.kind, label: inp.label, score: ok, max: total, xp: gain });
  return finish(next, ctx, { score: ok, max: total }, lines, gain);
}

export interface ExamInput {
  moduleId: string;
  n: number;
  label: string;
  score: number;
  max: number;
}
export function applyExam(s: UserState, ctx: Ctx, inp: ExamInput) {
  const key = `${inp.moduleId}:${inp.n}`;
  const prev = s.examBest[key];
  const lines: XpLine[] = [];
  let gain: number;
  if (!prev) {
    gain = Math.round((inp.score / inp.max) * 200);
    lines.push({ label: `Première tentative : ${Math.round(inp.score * 100) / 100}/${inp.max}`, xp: gain });
  } else {
    const improvement = Math.max(0, Math.round(((inp.score - prev.score) / inp.max) * 200));
    gain = 10 + improvement;
    lines.push({ label: 'Participation', xp: 10 });
    if (improvement > 0) lines.push({ label: 'Progression sur ton meilleur score', xp: improvement });
  }
  const best = !prev || inp.score > prev.score ? { score: inp.score, max: inp.max } : prev;
  let next: UserState = {
    ...s, examBest: { ...s.examBest, [key]: best },
    counters: { ...s.counters, exams: s.counters.exams + 1 },
  };
  next = pushAttempt(next, { moduleId: inp.moduleId, kind: 'exam', label: inp.label, score: inp.score, max: inp.max, xp: gain });
  return finish(next, ctx, { score: inp.score, max: inp.max }, lines, gain);
}

export interface CardsInput {
  moduleId: string;
  known: string[];
  unknown: string[];
}
export function applyCards(s: UserState, ctx: Ctx, inp: CardsInput) {
  const today = todayKey();
  const review = { ...s.review };
  for (const id of inp.known) {
    const k = `${inp.moduleId}:fc:${id}`;
    const cur = review[k];
    if (cur) { const nx = promote(cur, today); if (nx) review[k] = nx; else delete review[k]; }
    else review[k] = { box: 2, due: addDays(today, 3), seen: 1, ivl: 3, ease: 2.5, lapses: 0 };
  }
  for (const id of inp.unknown) review[`${inp.moduleId}:fc:${id}`] = demote(review[`${inp.moduleId}:fc:${id}`], today);
  const gain = Math.min(XP.cardCap, inp.known.length * XP.cardKnown);
  const lines: XpLine[] = gain ? [{ label: `${inp.known.length} carte${inp.known.length > 1 ? 's' : ''} maîtrisée${inp.known.length > 1 ? 's' : ''}`, xp: gain }] : [];
  let next: UserState = { ...s, review, counters: { ...s.counters, cardsKnown: s.counters.cardsKnown + inp.known.length } };
  next = pushAttempt(next, { moduleId: inp.moduleId, kind: 'cards', label: 'Cartes mémoire', score: inp.known.length, max: inp.known.length + inp.unknown.length, xp: gain });
  return finish(next, ctx, { score: inp.known.length, max: inp.known.length + inp.unknown.length }, lines, gain);
}

export function badgeProgressTotal(): number {
  return BADGES.length;
}
