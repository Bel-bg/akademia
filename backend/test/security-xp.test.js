delete process.env.SUPABASE_URL;
delete process.env.VITE_SUPABASE_URL;
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../server');
const content = require('../services/contentService');
const progression = require('../services/progressionService');
const progressStore = require('../services/progressService');

const DB_PATH = path.resolve(__dirname, '../data/db.json');

async function withServerAndDb(fn) {
  const originalDb = fs.existsSync(DB_PATH) ? fs.readFileSync(DB_PATH, 'utf8') : null;
  const server = app.listen(0);
  try {
    await fn(`http://127.0.0.1:${server.address().port}`);
  } finally {
    server.close();
    if (originalDb !== null) fs.writeFileSync(DB_PATH, originalDb, 'utf8');
  }
}

test('POST /api/progress/sync ignore xp, badges et compteurs envoyés par le client', async () => {
  await withServerAndDb(async (base) => {
    const suffix = `${Date.now().toString(36)}_sync`;
    const signup = await progressStore.signUpUser({
      email: `sec_${suffix}@akademia.test`,
      password: 'secretPassword123',
      username: `sec_${suffix}`.slice(0, 20),
      filiere: 'ARI',
    });

    const res = await fetch(`${base}/api/progress/sync`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${signup.token}`,
      },
      body: JSON.stringify({
        state: {
          xp: 500000,
          streak: 999,
          bestStreak: 999,
          dailyGoal: 120,
          badges: { 'level-20': new Date().toISOString() },
          counters: { quizzes: 999, perfectQuizzes: 999 },
          chaptersRead: { 'bdd-oracle': ['c1', 'c2'] },
        },
      }),
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.state.xp, 0);
    assert.equal(body.state.streak, 0);
    assert.deepEqual(body.state.badges, {});
    assert.equal(body.state.counters.quizzes, 0);
    assert.deepEqual(body.state.chaptersRead, {});
    assert.equal(body.state.dailyGoal, 120);
  });
});

test('POST /api/progress/actions sérialise les requêtes concurrentes (pas de double XP)', async () => {
  await withServerAndDb(async (base) => {
    const suffix = `${Date.now().toString(36)}_race`;
    const signup = await progressStore.signUpUser({
      email: `race_${suffix}@akademia.test`,
      password: 'secretPassword123',
      username: `race_${suffix}`.slice(0, 20),
      filiere: 'AIP',
    });
    const moduleMeta = content.getModules()[0];
    const chapterId = moduleMeta.chapters[0].id;

    const requests = Array.from({ length: 6 }, () =>
      fetch(`${base}/api/progress/actions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${signup.token}`,
        },
        body: JSON.stringify({
          action: { type: 'chapter-read', moduleId: moduleMeta.id, chapterId },
        }),
      }).then((r) => r.json()),
    );

    const responses = await Promise.all(requests);
    const rewarded = responses.filter((r) => r.summary !== null);
    assert.equal(rewarded.length, 1, 'un seul appel doit récompenser le chapitre');
    const reloaded = await progressStore.loadProgress(signup.token, signup.user.id);
    assert.equal(reloaded.xp, rewarded[0].state.xp);
  });
});

test('anti-farm quiz : rejouer les mêmes questions le même jour ne redonne pas d’XP', () => {
  const moduleMeta = content.getModules().find((m) => content.getQuiz(m.id).length >= 5);
  assert.ok(moduleMeta);
  const questions = content.getQuiz(moduleMeta.id).slice(0, 5);
  const results = questions.map((q) => ({ id: q.id, answerIndex: q.answer, elapsedSeconds: 10 }));

  const first = progression.applyAction(
    progression.defaultState(),
    { type: 'quiz', moduleId: moduleMeta.id, kind: 'qcm', label: 'QCM 1', results },
    content,
  );
  assert.ok(first.summary.xp > 0);

  const replay = progression.applyAction(
    first.state,
    { type: 'quiz', moduleId: moduleMeta.id, kind: 'qcm', label: 'QCM replay', results },
    content,
  );
  assert.equal(replay.summary.xp, 0);
  assert.equal(replay.state.xp, first.state.xp);
});

test('anti-farm cartes : rejouer les mêmes cartes le même jour ne redonne pas d’XP', () => {
  const moduleMeta = content.getModules().find((m) => content.getCards(m.id).length >= 3);
  assert.ok(moduleMeta);
  const cardIds = content.getCards(moduleMeta.id).slice(0, 3).map((c) => c.id);

  const first = progression.applyAction(
    progression.defaultState(),
    { type: 'cards', moduleId: moduleMeta.id, known: cardIds, unknown: [] },
    content,
  );
  assert.ok(first.summary.xp > 0);

  const replay = progression.applyAction(
    first.state,
    { type: 'cards', moduleId: moduleMeta.id, known: cardIds, unknown: [] },
    content,
  );
  assert.equal(replay.summary.xp, 0);
  assert.equal(replay.state.xp, first.state.xp);
});

test('anti-farm examen : les participations répétées sont plafonnées par jour', () => {
  const moduleMeta = content.getModules().find((m) => content.getExam(m.id, 1));
  assert.ok(moduleMeta);
  const exam = content.getExam(moduleMeta.id, 1);

  let state = progression.applyAction(
    progression.defaultState(),
    { type: 'exam', moduleId: moduleMeta.id, n: exam.n, score: exam.points },
    content,
  ).state;

  // 5 participations autorisées par jour, puis 0 XP à la 6e
  for (let i = 0; i < 5; i += 1) {
    const res = progression.applyAction(
      state,
      { type: 'exam', moduleId: moduleMeta.id, n: exam.n, score: exam.points },
      content,
    );
    assert.ok(res.summary.xp >= 10);
    state = res.state;
  }

  const sixth = progression.applyAction(
    state,
    { type: 'exam', moduleId: moduleMeta.id, n: exam.n, score: exam.points },
    content,
  );
  assert.equal(sixth.summary.xp, 0);
  assert.equal(sixth.state.xp, state.xp);
});
