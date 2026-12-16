const { randomUUID } = require('crypto');

const FILIERES = {
  ARI: {
    id: 'ARI',
    code: 'ARI',
    name: 'Architecture des Réseaux & IoT',
    theme: 'ciel',
  },
  AIP: {
    id: 'AIP',
    code: 'AIP',
    name: 'Automatique & Informatique Industrielle',
    theme: 'violet',
  },
};

const DEFAULT_THEME = 'ciel';

// Année d'études : 1, 2 ou 3 (toute autre valeur retombe sur 3 : comptes existants). Voir cursus.js.
const { normalizeAnnee } = require('./cursus');

function normalizeFiliere(value) {
  if (typeof value !== 'string') return null;
  const upper = value.trim().toUpperCase();
  return upper === 'ARI' || upper === 'AIP' ? upper : null;
}

function themeForFiliere(filiere) {
  const normalized = normalizeFiliere(filiere);
  return normalized ? FILIERES[normalized].theme : DEFAULT_THEME;
}

const XP = {
  chapterRead: 25,
  formationLesson: 20,
  formationDone: 60,
  questDone: 90,
  perfectQuiz: 30,
  goodQuiz: 15,
  badge: 20,
  cardKnown: 2,
  cardCap: 40,
  dailyGoal: 50,
  dailyBonus: 20,
  base: { 1: 10, 2: 15, 3: 20 },
};
// Plafonds journaliers anti-farm sur les actions répétables (XP brute avant multiplicateur d'événement).
const DAILY_QUIZ_XP_CAP = 2000;
const DAILY_CARDS_XP_CAP = 200;
const DAILY_EXAM_PARTICIPATION_CAP = 5;
const BOX_DAYS = { 1: 1, 2: 3, 3: 7, 4: 14, 5: 30 };

// Personnages de profil : débloqués par palier d'XP totale (jamais retirée, jamais « dépensée » — voir
// applySetCharacter). Palier aligné sur levelFromXp (1 + floor(sqrt(xp/40))) pour rester cohérent avec les
// niveaux affichés ailleurs. Doit rester synchronisé avec frontend/src/lib/characters.ts (même id, même seuil).
const CHARACTERS = [
  { id: 'recrue', name: 'Recrue', xpRequired: 0 },
  { id: 'eclaireur', name: 'Éclaireur', xpRequired: 160 },
  { id: 'artisan', name: 'Artisan', xpRequired: 640 },
  { id: 'strategeTech', name: 'Stratège', xpRequired: 1960 },
  { id: 'ingenieur', name: 'Ingénieur', xpRequired: 4840 },
  { id: 'architecte', name: 'Architecte', xpRequired: 9000 },
  { id: 'maitre', name: 'Maître', xpRequired: 14440 },
  { id: 'legende', name: 'Légende', xpRequired: 23040 },
];

// Rareté des badges, utilisée uniquement pour calculer le palier cosmétique affiché sur le profil (voir
// badgeTierFromBadges). Doit rester synchronisé avec le champ `rarity` de BADGES dans
// frontend/src/lib/gamification.ts.
const BADGE_RARITY = {
  'first-step': 'commun', 'reader-1': 'commun', 'reader-5': 'rare', 'reader-all': 'épique',
  'quiz-5': 'commun', 'quiz-25': 'rare', 'perfect-1': 'rare', 'perfect-5': 'épique',
  'combo-5': 'commun', 'combo-10': 'rare', 'combo-20': 'légendaire',
  'blitz-10': 'rare', 'blitz-20': 'épique',
  'exam-1': 'commun', 'exam-5': 'rare', 'exam-14': 'rare', 'exam-16': 'épique',
  'cards-50': 'rare', 'streak-3': 'commun', 'streak-7': 'rare', 'streak-30': 'légendaire',
  'formation-1': 'rare', 'formation-3': 'épique', 'quest-1': 'rare', 'quest-3': 'épique',
  'level-5': 'commun', 'level-10': 'rare', 'level-20': 'légendaire',
};
const BADGE_TIER_RANK = { commun: 1, rare: 2, épique: 3, légendaire: 4 };

// Palier cosmétique maximal (0 = aucun badge, 4 = au moins un badge légendaire) — cumulatif : atteindre un
// palier supérieur conserve visuellement les symboles des paliers inférieurs (voir CustomAvatar côté front).
function badgeTierFromBadges(badges) {
  if (!badges || typeof badges !== 'object') return 0;
  let max = 0;
  for (const id of Object.keys(badges)) {
    const rank = BADGE_TIER_RANK[BADGE_RARITY[id]] || 0;
    if (rank > max) max = rank;
  }
  return max;
}

function characterIdIsValid(id) {
  return typeof id === 'string' && CHARACTERS.some((c) => c.id === id);
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function dateOffset(key, days) {
  const date = new Date(`${key}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function dayDifference(a, b) {
  return Math.round((Date.parse(`${b}T00:00:00.000Z`) - Date.parse(`${a}T00:00:00.000Z`)) / 86400000);
}

function levelFromXp(xp) {
  return 1 + Math.floor(Math.sqrt(Math.max(0, xp) / 40));
}

function defaultState() {
  return {
    v: 1,
    filiere: null,
    theme: DEFAULT_THEME,
    xp: 0,
    streak: 0,
    bestStreak: 0,
    lastActive: null,
    daily: { date: todayKey(), xp: 0 },
    dailyGoal: XP.dailyGoal,
    chaptersRead: {},
    formations: {},
    quests: {},
    studySprints: {},
    archivedModules: {},
    attempts: [],
    badges: {},
    review: {},
    chapterStats: {},
    examBest: {},
    counters: { quizzes: 0, perfectQuizzes: 0, blitzBest: 0, maxCombo: 0, cardsKnown: 0, exams: 0, formations: 0, quests: 0 },
    characterId: null,
  };
}

function sanitizeDaily(rawDaily, today = todayKey()) {
  const src = rawDaily && typeof rawDaily === 'object' && !Array.isArray(rawDaily) ? rawDaily : {};
  const date = typeof src.date === 'string' ? src.date : today;
  if (date !== today) {
    return { date: today, xp: 0, quizXp: 0, cardsXp: 0, examParticipation: 0, rewardedQuizIds: [], rewardedCardIds: [] };
  }
  const cleanIds = (list) =>
    Array.isArray(list) ? [...new Set(list.filter((id) => typeof id === 'string' && id.length <= 160))].slice(-2000) : [];
  return {
    date,
    xp: Math.max(0, Math.floor(Number(src.xp) || 0)),
    quizXp: Math.max(0, Math.floor(Number(src.quizXp) || 0)),
    cardsXp: Math.max(0, Math.floor(Number(src.cardsXp) || 0)),
    examParticipation: Math.max(0, Math.floor(Number(src.examParticipation) || 0)),
    rewardedQuizIds: cleanIds(src.rewardedQuizIds),
    rewardedCardIds: cleanIds(src.rewardedCardIds),
  };
}

function normalizeState(raw) {
  const base = defaultState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const state = { ...base, ...raw };
  state.xp = Math.max(0, Math.floor(Number(raw.xp) || 0));
  state.streak = Math.max(0, Math.floor(Number(raw.streak) || 0));
  state.bestStreak = Math.max(state.streak, Math.floor(Number(raw.bestStreak) || 0));
  state.filiere = normalizeFiliere(raw.filiere);
  state.theme = themeForFiliere(state.filiere);
  state.daily = { ...base.daily, ...(raw.daily && typeof raw.daily === 'object' ? raw.daily : {}) };
  state.daily.xp = Math.max(0, Math.floor(Number(state.daily.xp) || 0));
  state.counters = { ...base.counters, ...(raw.counters || {}) };
  for (const key of ['chaptersRead', 'formations', 'quests', 'studySprints', 'archivedModules', 'attempts', 'badges', 'review', 'chapterStats', 'examBest']) {
    if (!raw[key] || typeof raw[key] !== 'object') state[key] = base[key];
  }
  if (Array.isArray(state.studySprints)) state.studySprints = base.studySprints;
  if (Array.isArray(state.archivedModules)) state.archivedModules = base.archivedModules;
  if (!Array.isArray(state.attempts)) state.attempts = [];
  state.characterId = characterIdIsValid(raw.characterId) ? raw.characterId : null;
  return state;
}

function badgeIds(state, modules) {
  const readCount = Object.values(state.chaptersRead).reduce((sum, list) => sum + list.length, 0);
  const bestExamRatio = Object.values(state.examBest).reduce((best, exam) => Math.max(best, exam.max ? exam.score / exam.max : 0), 0);
  const allRead = modules.some((module) => module.chapters.length > 0 && (state.chaptersRead[module.id]?.length || 0) >= module.chapters.length);
  const candidates = [
    ['first-step', state.attempts.length >= 1], ['reader-1', readCount >= 1], ['reader-5', readCount >= 5], ['reader-all', allRead],
    ['quiz-5', state.counters.quizzes >= 5], ['quiz-25', state.counters.quizzes >= 25], ['perfect-1', state.counters.perfectQuizzes >= 1],
    ['perfect-5', state.counters.perfectQuizzes >= 5], ['combo-5', state.counters.maxCombo >= 5], ['combo-10', state.counters.maxCombo >= 10],
    ['combo-20', state.counters.maxCombo >= 20], ['blitz-10', state.counters.blitzBest >= 10], ['blitz-20', state.counters.blitzBest >= 20],
    ['exam-1', state.counters.exams >= 1], ['exam-5', state.counters.exams >= 5], ['exam-14', bestExamRatio >= 0.7],
    ['exam-16', bestExamRatio >= 0.8], ['cards-50', state.counters.cardsKnown >= 50], ['streak-3', state.bestStreak >= 3],
    ['streak-7', state.bestStreak >= 7], ['streak-30', state.bestStreak >= 30], ['formation-1', (state.counters.formations || 0) >= 1], ['formation-3', (state.counters.formations || 0) >= 3], ['quest-1', (state.counters.quests || 0) >= 1], ['quest-3', (state.counters.quests || 0) >= 3], ['level-5', levelFromXp(state.xp) >= 5],
    ['level-10', levelFromXp(state.xp) >= 10], ['level-20', levelFromXp(state.xp) >= 20],
  ];
  return candidates.filter(([id, earned]) => earned && !state.badges[id]).map(([id]) => id);
}

function touch(state, gain) {
  const today = todayKey();
  const streak = state.lastActive === today ? state.streak : state.lastActive && dayDifference(state.lastActive, today) === 1 ? state.streak + 1 : 1;
  const daily = sanitizeDaily(state.daily, today);
  const goalReached = daily.xp < state.dailyGoal && daily.xp + gain >= state.dailyGoal;
  const total = state.xp + gain + (goalReached ? XP.dailyBonus : 0);
  daily.xp += gain + (goalReached ? XP.dailyBonus : 0);
  return {
    state: { ...state, xp: total, streak, bestStreak: Math.max(state.bestStreak, streak), lastActive: today, daily },
    goalReached,
  };
}

function finish(state, modules, base, lines, rawGain) {
  // Événement XP lancé depuis le Centre de contrôle (×1 par défaut, toujours temporaire).
  const multiplier = require('./controlService').effectiveXpMultiplier();
  const gain = multiplier > 1 && rawGain > 0 ? Math.round(rawGain * multiplier) : rawGain;
  if (gain > rawGain) lines.push({ label: `Événement XP ×${multiplier}`, xp: gain - rawGain });
  const initialLevel = levelFromXp(state.xp);
  const touched = touch(state, gain);
  if (touched.goalReached) lines.push({ label: 'Objectif du jour atteint', xp: XP.dailyBonus });
  let next = touched.state;
  const newBadges = [];
  for (let pass = 0; pass < 3; pass += 1) {
    const earned = badgeIds(next, modules);
    if (!earned.length) break;
    const badges = { ...next.badges };
    earned.forEach((id) => { badges[id] = new Date().toISOString(); });
    next = { ...next, badges, xp: next.xp + earned.length * XP.badge, daily: { ...next.daily, xp: next.daily.xp + earned.length * XP.badge } };
    newBadges.push(...earned);
  }
  if (newBadges.length) lines.push({ label: `${newBadges.length} badge${newBadges.length > 1 ? 's' : ''} débloqué${newBadges.length > 1 ? 's' : ''}`, xp: newBadges.length * XP.badge });
  const newLevel = levelFromXp(next.xp);
  return {
    state: next,
    summary: {
      ...base,
      xp: gain + (touched.goalReached ? XP.dailyBonus : 0) + newBadges.length * XP.badge,
      lines,
      levelUp: newLevel > initialLevel,
      prevLevel: initialLevel,
      newLevel,
      newBadges,
    },
  };
}

function addAttempt(state, attempt) {
  const entry = { id: randomUUID(), at: new Date().toISOString(), ...attempt };
  return { ...state, attempts: [...state.attempts, entry].slice(-300) };
}

// Répétition espacée adaptative (type SM-2) : voir frontend/src/lib/progress.ts (même algorithme).
const GRADUATE_DAYS = 60;
const boxOf = (ivl) => (ivl <= 1 ? 1 : ivl <= 3 ? 2 : ivl <= 7 ? 3 : ivl <= 14 ? 4 : 5);

function promote(item, today) {
  const prev = item.ivl ?? BOX_DAYS[item.box] ?? 1;
  const ease = Math.min(3, (item.ease ?? 2.5) + 0.05);
  const ivl = prev <= 1 ? 3 : prev <= 3 ? 7 : Math.round(prev * ease);
  if (ivl >= GRADUATE_DAYS) return null;
  return { box: boxOf(ivl), due: dateOffset(today, ivl), seen: item.seen + 1, ivl, ease, lapses: item.lapses ?? 0 };
}

function demote(item, today) {
  return {
    box: 1, due: dateOffset(today, 1), seen: (item?.seen || 0) + 1, ivl: 1,
    ease: Math.max(1.3, (item?.ease ?? 2.5) - 0.2), lapses: (item?.lapses ?? 0) + 1,
  };
}

function requireModule(moduleId, content) {
  const module = content.getModule(moduleId);
  if (!module) throw new Error('Module introuvable');
  return module;
}

function applyChapterRead(state, modules, moduleId, chapterId, content) {
  const module = requireModule(moduleId, content);
  if (!module.chapters.some((chapter) => chapter.id === chapterId)) throw new Error('Chapitre invalide');
  const read = state.chaptersRead[moduleId] || [];
  if (read.includes(chapterId)) return { state, summary: null };
  const next = { ...state, chaptersRead: { ...state.chaptersRead, [moduleId]: [...read, chapterId] } };
  return finish(next, modules, { score: 1, max: 1 }, [{ label: 'Chapitre terminé', xp: XP.chapterRead }], XP.chapterRead);
}

function applyFormationLesson(state, modules, input, content) {
  requireModule(input.moduleId, content);
  const formation = content.getFormations(input.moduleId).find((item) => item.id === input.formationId);
  if (!formation) throw new Error('Formation invalide');
  if (!formation.lessons.some((lesson) => lesson.id === input.lessonId)) throw new Error('Leçon invalide');
  const key = `${input.moduleId}:${input.formationId}`;
  const done = (state.formations || {})[key] || [];
  if (done.includes(input.lessonId)) return { state, summary: null };
  const nextDone = [...done, input.lessonId];
  const finished = formation.lessons.every((lesson) => nextDone.includes(lesson.id));
  const lines = [{ label: 'Leçon terminée', xp: XP.formationLesson }];
  let gain = XP.formationLesson;
  if (finished) { lines.push({ label: `Formation « ${formation.title} » terminée`, xp: XP.formationDone }); gain += XP.formationDone; }
  const next = {
    ...state,
    formations: { ...(state.formations || {}), [key]: nextDone },
    counters: { ...state.counters, formations: (state.counters.formations || 0) + (finished ? 1 : 0) },
  };
  return finish(next, modules, { score: nextDone.length, max: formation.lessons.length }, lines, gain);
}

function applyQuest(state, modules, input, content) {
  requireModule(input.moduleId, content);
  const quest = content.getQuests(input.moduleId).find((item) => item.id === input.questId);
  if (!quest) throw new Error('Quête invalide');
  const done = (state.quests || {})[input.moduleId] || [];
  if (done.includes(quest.id)) return { state, summary: null };
  const nextDone = [...done, quest.id];
  const total = content.getQuests(input.moduleId).length;
  const next = {
    ...state,
    quests: { ...(state.quests || {}), [input.moduleId]: nextDone },
    counters: { ...state.counters, quests: (state.counters.quests || 0) + 1 },
  };
  return finish(next, modules, { score: nextDone.length, max: total }, [{ label: `Mission « ${quest.title} » accomplie`, xp: XP.questDone }], XP.questDone);
}

function applyQuiz(state, modules, input, content) {
  const module = requireModule(input.moduleId, content);
  if (!['qcm', 'blitz', 'review'].includes(input.kind) || !Array.isArray(input.results) || input.results.length > 100) throw new Error('Tentative invalide');
  const questions = new Map(content.getQuiz(input.moduleId).map((question) => [question.id, question]));
  const today = todayKey();
  const daily = sanitizeDaily(state.daily, today);
  const rewardedSet = new Set(daily.rewardedQuizIds);
  const ids = new Set();
  let combo = 0;
  let maxCombo = 0;
  let answerXp = 0;
  let newlyRewardedCount = 0;
  const results = input.results.map((result) => {
    const question = questions.get(result.id);
    if (!question || ids.has(result.id) || !Number.isInteger(result.answerIndex) || result.answerIndex < 0 || result.answerIndex >= question.options.length) throw new Error('Réponse invalide');
    ids.add(result.id);
    const correct = result.answerIndex === question.answer;
    const elapsedSeconds = Math.max(0, Math.min(60, Number(result.elapsedSeconds) || 0));
    const qKey = `${input.moduleId}:${question.id}`;
    if (correct) {
      combo += 1;
      maxCombo = Math.max(maxCombo, combo);
      if (!rewardedSet.has(qKey)) {
        rewardedSet.add(qKey);
        newlyRewardedCount += 1;
        answerXp += Math.round(XP.base[question.difficulty] * (1 + Math.min(combo - 1, 4) * 0.25)) + (elapsedSeconds < 6 ? 3 : 0);
      }
    } else combo = 0;
    return { id: question.id, chapter: question.chapter, correct };
  });
  const correctCount = results.filter((result) => result.correct).length;
  const total = results.length;
  const perfect = total >= 5 && correctCount === total;
  let bonus = 0;
  if (input.kind !== 'blitz' && newlyRewardedCount > 0) {
    if (perfect && newlyRewardedCount === total) bonus = XP.perfectQuiz;
    else if (total >= 5 && correctCount / total >= 0.8 && newlyRewardedCount >= Math.ceil(total * 0.8)) bonus = XP.goodQuiz;
  }
  const remainingQuizCap = Math.max(0, DAILY_QUIZ_XP_CAP - daily.quizXp);
  const cappedTotal = Math.min(remainingQuizCap, answerXp + bonus);
  const cappedAnswerXp = Math.min(answerXp, cappedTotal);
  const cappedBonus = Math.max(0, cappedTotal - cappedAnswerXp);
  const lines = [];
  if (cappedAnswerXp > 0) lines.push({ label: `${newlyRewardedCount} bonne${newlyRewardedCount > 1 ? 's' : ''} réponse${newlyRewardedCount > 1 ? 's' : ''}`, xp: cappedAnswerXp });
  if (cappedBonus === XP.perfectQuiz) lines.push({ label: 'Sans faute !', xp: cappedBonus });
  else if (cappedBonus === XP.goodQuiz) lines.push({ label: 'Plus de 80 %', xp: cappedBonus });
  else if (cappedBonus > 0) lines.push({ label: 'Bonus quiz', xp: cappedBonus });

  const review = { ...state.review };
  const chapterStats = { ...state.chapterStats };
  for (const result of results) {
    const key = `${input.moduleId}:${result.id}`;
    const current = review[key];
    if (result.correct) {
      if (current) { const next = promote(current, today); if (next) review[key] = next; else delete review[key]; }
    } else review[key] = demote(current, today);
    const statKey = `${input.moduleId}:${result.chapter}`;
    const previous = chapterStats[statKey] || { answered: 0, correct: 0 };
    chapterStats[statKey] = { answered: previous.answered + 1, correct: previous.correct + (result.correct ? 1 : 0) };
  }
  const next = {
    ...state,
    daily: {
      ...daily,
      quizXp: daily.quizXp + cappedTotal,
      rewardedQuizIds: [...rewardedSet].slice(-2000),
    },
    review,
    chapterStats,
    counters: {
      ...state.counters,
      quizzes: state.counters.quizzes + (input.kind === 'blitz' ? 0 : 1),
      perfectQuizzes: state.counters.perfectQuizzes + (perfect && input.kind !== 'blitz' ? 1 : 0),
      blitzBest: input.kind === 'blitz' ? Math.max(state.counters.blitzBest, correctCount) : state.counters.blitzBest,
      maxCombo: Math.max(state.counters.maxCombo, maxCombo),
    },
  };
  const attempted = addAttempt(next, { moduleId: module.id, kind: input.kind, label: String(input.label || (input.kind === 'blitz' ? 'Défi éclair' : 'QCM')).slice(0, 120), score: correctCount, max: total, xp: cappedTotal });
  return { ...finish(attempted, modules, { score: correctCount, max: total }, lines, cappedTotal), results };
}

function applyExam(state, modules, input, content) {
  const module = requireModule(input.moduleId, content);
  const examNumber = Number(input.n);
  const exam = Number.isInteger(examNumber) && examNumber > 0 ? content.getExam(module.id, examNumber) : null;
  const score = Number(input.score);
  if (!exam || !Number.isFinite(score) || score < 0 || score > exam.points) throw new Error('Note invalide');
  const today = todayKey();
  const daily = sanitizeDaily(state.daily, today);
  const key = `${module.id}:${exam.n}`;
  const previous = state.examBest[key];
  let participationXp = 0;
  let nextParticipationCount = daily.examParticipation;
  if (previous && daily.examParticipation < DAILY_EXAM_PARTICIPATION_CAP) {
    participationXp = 10;
    nextParticipationCount += 1;
  }
  const improvementXp = previous ? Math.max(0, Math.round(((score - previous.score) / exam.points) * 200)) : Math.round((score / exam.points) * 200);
  const gain = previous ? participationXp + improvementXp : improvementXp;
  const lines = previous
    ? [
        ...(participationXp ? [{ label: 'Participation', xp: participationXp }] : []),
        ...(improvementXp > 0 ? [{ label: 'Progression sur ton meilleur score', xp: improvementXp }] : []),
      ]
    : [{ label: `Première tentative : ${Math.round(score * 100) / 100}/${exam.points}`, xp: gain }];
  const best = !previous || score > previous.score ? { score, max: exam.points } : previous;
  const next = {
    ...state,
    daily: { ...daily, examParticipation: nextParticipationCount },
    examBest: { ...state.examBest, [key]: best },
    counters: { ...state.counters, exams: state.counters.exams + 1 },
  };
  const attempted = addAttempt(next, { moduleId: module.id, kind: 'exam', label: exam.title, score, max: exam.points, xp: gain });
  return finish(attempted, modules, { score, max: exam.points }, lines, gain);
}

function applyCards(state, modules, input, content) {
  const module = requireModule(input.moduleId, content);
  if (!Array.isArray(input.known) || !Array.isArray(input.unknown) || input.known.length + input.unknown.length > 100) throw new Error('Série de cartes invalide');
  const cards = new Set(content.getCards(module.id).map((card) => card.id));
  const known = [...new Set(input.known)];
  const unknown = [...new Set(input.unknown)];
  if ([...known, ...unknown].some((id) => !cards.has(id)) || known.some((id) => unknown.includes(id))) throw new Error('Carte invalide');
  const today = todayKey();
  const daily = sanitizeDaily(state.daily, today);
  const rewardedCards = new Set(daily.rewardedCardIds);
  const review = { ...state.review };
  let newKnownCount = 0;
  for (const id of known) {
    const key = `${module.id}:fc:${id}`;
    if (!rewardedCards.has(key)) {
      rewardedCards.add(key);
      newKnownCount += 1;
    }
    const current = review[key];
    if (current) { const next = promote(current, today); if (next) review[key] = next; else delete review[key]; }
    else review[key] = { box: 2, due: dateOffset(today, 3), seen: 1, ivl: 3, ease: 2.5, lapses: 0 };
  }
  for (const id of unknown) review[`${module.id}:fc:${id}`] = demote(review[`${module.id}:fc:${id}`], today);
  const rawGain = Math.min(XP.cardCap, newKnownCount * XP.cardKnown);
  const gain = Math.min(Math.max(0, DAILY_CARDS_XP_CAP - daily.cardsXp), rawGain);
  const lines = gain ? [{ label: `${newKnownCount} carte${newKnownCount > 1 ? 's' : ''} maîtrisée${newKnownCount > 1 ? 's' : ''}`, xp: gain }] : [];
  const next = {
    ...state,
    daily: {
      ...daily,
      cardsXp: daily.cardsXp + gain,
      rewardedCardIds: [...rewardedCards].slice(-2000),
    },
    review,
    counters: { ...state.counters, cardsKnown: state.counters.cardsKnown + known.length },
  };
  const attempted = addAttempt(next, { moduleId: module.id, kind: 'cards', label: 'Cartes mémoire', score: known.length, max: known.length + unknown.length, xp: gain });
  return finish(attempted, modules, { score: known.length, max: known.length + unknown.length }, lines, gain);
}

function applySetFiliere(state, filiereInput) {
  if (state.filiere) {
    throw new Error('La filière ne peut plus être modifiée une fois choisie.');
  }
  const filiere = normalizeFiliere(filiereInput);
  if (!filiere) throw new Error('Filière invalide (ARI ou AIP attendu)');
  const next = {
    ...state,
    filiere,
    theme: themeForFiliere(filiere),
  };
  return { state: next, summary: null };
}

// Palier à atteindre, jamais « dépensé » : l'XP du joueur n'est jamais réduite pour débloquer ou équiper un
// personnage (elle sert déjà au niveau, au classement et au score de la Battle — la diminuer les fausserait).
function applySetCharacter(state, characterId) {
  if (!characterIdIsValid(characterId)) throw new Error('Personnage invalide');
  const def = CHARACTERS.find((c) => c.id === characterId);
  if (state.xp < def.xpRequired) throw new Error('Ce personnage n’est pas encore débloqué.');
  return { state: { ...state, characterId }, summary: null };
}

function validDateKey(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function applyStartStudySprint(state, input, content) {
  const module = requireModule(input.moduleId, content);
  const { startDate, endDate, timeZone } = input;
  if (state.archivedModules[input.moduleId]) throw new Error('Restaure ce module avant de créer un sprint.');
  if (!validDateKey(startDate) || !validDateKey(endDate) || endDate < startDate) {
    throw new Error('La date de fin doit être aujourd’hui ou ultérieure.');
  }
  const days = (Date.parse(`${endDate}T00:00:00Z`) - Date.parse(`${startDate}T00:00:00Z`)) / 86400000;
  if (days > 365) throw new Error('Un sprint ne peut pas dépasser un an.');
  if (typeof timeZone !== 'string' || timeZone.length > 100) throw new Error('Fuseau horaire invalide.');
  try {
    new Intl.DateTimeFormat('fr-FR', { timeZone });
  } catch {
    throw new Error('Fuseau horaire invalide.');
  }
  const otherActive = Object.values(state.studySprints).find((sprint) =>
    sprint?.status === 'active' && sprint.moduleId !== input.moduleId,
  );

  const read = new Set(state.chaptersRead[input.moduleId] || []);
  const remaining = module.chapters.filter((chapter) => !read.has(chapter.id));
  const dateCount = days + 1;
  const plan = {};
  let offset = 0;
  for (let day = 0; day < dateCount && offset < remaining.length; day += 1) {
    const count = Math.ceil((remaining.length - offset) / (dateCount - day));
    const date = new Date(`${startDate}T00:00:00.000Z`);
    date.setUTCDate(date.getUTCDate() + day);
    plan[date.toISOString().slice(0, 10)] = remaining.slice(offset, offset + count).map((chapter) => chapter.id);
    offset += count;
  }
  const now = new Date().toISOString();
  const studySprints = { ...state.studySprints };
  if (otherActive) {
    studySprints[otherActive.moduleId] = { ...otherActive, status: 'cancelled', cancelledAt: now };
  }
  const sprint = {
    moduleId: input.moduleId,
    startDate,
    endDate,
    timeZone,
    plan,
    status: 'active',
    createdAt: now,
  };
  return { state: { ...state, studySprints: { ...studySprints, [input.moduleId]: sprint } }, summary: null };
}

function applyCompleteStudySprint(state, moduleId) {
  const sprint = state.studySprints[moduleId];
  if (!sprint || sprint.status !== 'active') throw new Error('Aucun sprint actif pour ce module.');
  const now = new Date().toISOString();
  return {
    state: {
      ...state,
      studySprints: { ...state.studySprints, [moduleId]: { ...sprint, status: 'completed', completedAt: now } },
      archivedModules: { ...state.archivedModules, [moduleId]: now },
    },
    summary: null,
  };
}

function applyRestoreModule(state, moduleId, content) {
  requireModule(moduleId, content);
  const archivedModules = { ...state.archivedModules };
  delete archivedModules[moduleId];
  return { state: { ...state, archivedModules }, summary: null };
}

function applyAction(rawState, input, content) {
  const state = normalizeState(rawState);
  const modules = content.getModules();
  if (!input || typeof input !== 'object') throw new Error('Action invalide');
  if (input.type === 'set-filiere') return applySetFiliere(state, input.filiere);
  if (input.type === 'set-character') return applySetCharacter(state, input.characterId);
  if (input.type === 'start-study-sprint') return applyStartStudySprint(state, input, content);
  if (input.type === 'complete-study-sprint') return applyCompleteStudySprint(state, input.moduleId);
  if (input.type === 'restore-module') return applyRestoreModule(state, input.moduleId, content);
  if (input.type === 'chapter-read') return applyChapterRead(state, modules, input.moduleId, input.chapterId, content);
  if (input.type === 'formation-lesson') return applyFormationLesson(state, modules, input, content);
  if (input.type === 'quest') return applyQuest(state, modules, input, content);
  if (input.type === 'quiz') return applyQuiz(state, modules, input, content);
  if (input.type === 'exam') return applyExam(state, modules, input, content);
  if (input.type === 'cards') return applyCards(state, modules, input, content);
  if (input.type === 'reset') return { state: { ...defaultState(), filiere: state.filiere, theme: themeForFiliere(state.filiere) }, summary: null };
  throw new Error('Action inconnue');
}

function importLegacyState(rawState, content) {
  if (!rawState || typeof rawState !== 'object' || Array.isArray(rawState)) throw new Error('Progression à importer invalide');
  const modules = content.getModules();
  const filiere = normalizeFiliere(rawState.filiere);
  let state = { ...defaultState(), filiere, theme: themeForFiliere(filiere) };
  const readEntries = Object.entries(rawState.chaptersRead || {});
  if (readEntries.length > 20) throw new Error('Progression à importer trop volumineuse');
  let importedChapters = 0;
  for (const [moduleId, chapterIds] of readEntries) {
    if (!Array.isArray(chapterIds)) continue;
    for (const chapterId of [...new Set(chapterIds)].slice(0, 20)) {
      if (importedChapters >= 20) break;
      try {
        const next = applyChapterRead(state, modules, moduleId, chapterId, content).state;
        if (next.xp > state.xp) importedChapters += 1;
        state = next;
      } catch { /* ignore unknown legacy content */ }
    }
  }
  const examEntries = Object.entries(rawState.examBest || {});
  if (examEntries.length > 5) throw new Error('Progression à importer trop volumineuse');
  for (const [key, best] of examEntries.slice(0, 5)) {
    const match = key.match(/^([a-z0-9-]+):(\d+)$/i);
    if (!match || !best || typeof best !== 'object') continue;
    const exam = content.getExam(match[1], Number(match[2]));
    const score = Number(best.score);
    if (!exam || Number(best.max) !== exam.points || !Number.isFinite(score) || score < 0 || score > exam.points) continue;
    state = applyExam(state, modules, { moduleId: match[1], n: exam.n, score }, content).state;
  }
  return state;
}

function getBattleWeekBounds(date = new Date()) {
  const d = new Date(date);
  const day = d.getDay(); // 0: Dimanche, 1: Lundi, ..., 6: Samedi
  const daysSinceMonday = (day + 6) % 7; // Lundi = 0, Mardi = 1, ..., Samedi = 5, Dimanche = 6

  const monday = new Date(d);
  monday.setDate(d.getDate() - daysSinceMonday);
  monday.setHours(0, 0, 0, 0);

  const saturday18h = new Date(monday);
  saturday18h.setDate(monday.getDate() + 5);
  saturday18h.setHours(18, 0, 0, 0);

  const nextMonday = new Date(monday);
  nextMonday.setDate(monday.getDate() + 7);
  nextMonday.setHours(0, 0, 0, 0);

  const isFinished = d.getTime() >= saturday18h.getTime();

  const year = monday.getFullYear();
  const month = String(monday.getMonth() + 1).padStart(2, '0');
  const dayOfMonth = String(monday.getDate()).padStart(2, '0');
  const id = `battle-${year}-${month}-${dayOfMonth}`;

  const satDay = String(saturday18h.getDate()).padStart(2, '0');
  const satMonth = String(saturday18h.getMonth() + 1).padStart(2, '0');
  const weekLabel = `Semaine du ${dayOfMonth}/${month} au ${satDay}/${satMonth}`;

  return {
    id,
    weekLabel,
    startsAt: monday.toISOString(),
    endsAt: saturday18h.toISOString(),
    nextStartsAt: nextMonday.toISOString(),
    isFinished,
  };
}

// La Battle oppose ARI et AIP et ne concerne que la classe IG3 (seule à avoir des spécialités).
// L'identifiant reste `battle-AAAA-MM-JJ` (historique existant). Le paramètre `annee` est conservé
// pour compatibilité mais ignoré : toute autre classe n'a pas de Battle.
//
// Le score de la Battle ne doit compter QUE l'XP gagnée depuis le début de la semaine en cours : chaque
// utilisateur conserve tout son XP de profil (classement général, niveau…), mais le score de son camp
// repart de zéro chaque semaine. `baselines` est une map { [userId]: xpAuDébutDeLaSemaine } fournie par
// l'appelant (progressService), déjà renseignée pour chaque utilisateur courant (voir la logique de
// `getBattleData`). Un utilisateur absent de cette map est traité comme n'ayant pas encore gagné d'XP
// cette semaine (delta = 0), jamais comme comptant tout son total historique.
//
// Si `baselines` vaut `null`/`undefined` (aucune notion de semaine fournie par l'appelant — cas des
// anciens appels et des tests), on retombe sur l'ancien comportement : le score compte l'XP totale.
function computeBattleScores(users = {}, referenceDate = new Date(), _annee = 3, baselines = null) {
  const wantedAnnee = 3;
  const bounds = getBattleWeekBounds(referenceDate);
  const userEntries = Object.entries(users || {}).filter(
    ([, u]) => (u.programme ?? u.state?.programme ?? 'IG') === 'IG' && normalizeAnnee(u.annee ?? u.state?.annee) === wantedAnnee,
  );

  let ariScore = 0;
  let aipScore = 0;
  let ariMembers = 0;
  let aipMembers = 0;

  for (const [id, u] of userEntries) {
    const filiere = normalizeFiliere(u.state?.filiere ?? u.filiere);
    const xp = Number(u.state?.xp ?? u.xp) || 0;
    const base = baselines && Object.prototype.hasOwnProperty.call(baselines, id) ? Number(baselines[id]) || 0 : baselines ? xp : 0;
    const weeklyXp = Math.max(0, xp - base);
    if (filiere === 'ARI') {
      ariScore += weeklyXp;
      ariMembers += 1;
    } else if (filiere === 'AIP') {
      aipScore += weeklyXp;
      aipMembers += 1;
    }
  }

  let winner = null;
  if (bounds.isFinished) {
    if (aipScore > ariScore) winner = 'AIP';
    else if (ariScore > aipScore) winner = 'ARI';
    else winner = 'EGALITE';
  }

  return {
    ...bounds,
    annee: wantedAnnee,
    ariScore,
    aipScore,
    ariMembers,
    aipMembers,
    winner,
    status: bounds.isFinished ? 'completed' : 'active',
  };
}

module.exports = {
  FILIERES,
  DEFAULT_THEME,
  normalizeFiliere,
  normalizeAnnee,
  themeForFiliere,
  applyAction,
  promote,
  demote,
  defaultState,
  importLegacyState,
  normalizeState,
  levelFromXp,
  getBattleWeekBounds,
  computeBattleScores,
  CHARACTERS,
  badgeTierFromBadges,
};