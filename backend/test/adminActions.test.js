process.env.ADMIN_PASSWORD = 'secret-de-test';
process.env.CONTROLS_FILE = require('path').join(require('os').tmpdir(), `akademia-actions-${process.pid}.json`);
const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../server');
const content = require('../services/contentService');
const progression = require('../services/progressionService');
const progressService = require('../services/progressService');
const controlService = require('../services/controlService');
const adminUsers = require('../services/adminUserService');

const ID = '3f1c2a54-9b1e-4c7d-8a21-5d6e7f809a1b';
const AUTH = { Authorization: 'Bearer secret-de-test', 'Content-Type': 'application/json' };
const moduleMeta = content.getModules()[0];
const readChapter = () => progression.applyAction(progression.defaultState(), { type: 'chapter-read', moduleId: moduleMeta.id, chapterId: moduleMeta.chapters[0].id }, content);

test.afterEach(() => controlService.update({ xpMultiplier: 1, leaderboardFrozen: false }));

test('multiplicateur d’XP : appliqué aux gains, visible dans le bilan, borné à ×5, retiré à l’échéance', () => {
  const base = readChapter().state.xp;
  controlService.update({ xpMultiplier: 2, xpBoostMinutes: 60 });
  const boosted = readChapter();
  assert.ok(boosted.state.xp > base);
  assert.ok(boosted.summary.lines.some((l) => /Événement XP ×2/.test(l.label)));
  controlService.update({ xpMultiplier: 99 });
  assert.equal(controlService.get().xpMultiplier, 5);
  assert.equal(controlService.publicStatus().xpBoost.multiplier, 5);
  controlService.update({ xpMultiplier: 1 });
  assert.equal(readChapter().state.xp, base);
  assert.equal(controlService.publicStatus().xpBoost, null);
});

test('un multiplicateur expiré est retiré tout seul', () => {
  controlService.update({ xpMultiplier: 3, xpBoostMinutes: 15 });
  const realNow = Date.now;
  Date.now = () => realNow() + 16 * 60_000;
  try { assert.equal(controlService.effectiveXpMultiplier(), 1); } finally { Date.now = realNow; }
});

test('classement gelé : la première lecture est resservie, le dégel recharge', async () => {
  let n = 0;
  const load = async () => ({ call: ++n });
  assert.equal((await controlService.leaderboardSnapshot('k', load)).call, 1);
  assert.equal((await controlService.leaderboardSnapshot('k', load)).call, 2);
  controlService.update({ leaderboardFrozen: true });
  const frozen = await controlService.leaderboardSnapshot('k', load);
  assert.equal((await controlService.leaderboardSnapshot('k', load)).call, frozen.call);
  controlService.update({ leaderboardFrozen: false });
  assert.notEqual((await controlService.leaderboardSnapshot('k', load)).call, frozen.call);
});

function mockProgress(overrides) {
  const saved = {};
  const originals = {};
  const fakes = {
    listUsersForAdmin: async () => [{ id: ID, username: 'awa', email: 'awa@example.com', xp: 120, level: 2, streak: 3, state: { badges: { a: 1 }, chaptersRead: { m: ['1', '2'] }, characterId: 'x' } }],
    setUserBan: async (id, hours) => { saved.ban = { id, hours }; },
    loadProgress: async () => ({ ...progression.defaultState(), xp: 100 }),
    saveProgress: async (_t, id, state) => { saved.state = state; return state; },
    ...overrides,
  };
  for (const [k, v] of Object.entries(fakes)) { originals[k] = progressService[k]; progressService[k] = v; }
  return { saved, restore: () => Object.assign(progressService, originals) };
}

test('comptes : recherche, fiche en lecture seule et suspension (durées validées)', async () => {
  const m = mockProgress();
  try {
    assert.equal((await adminUsers.listUsers('AWA'))[0].username, 'awa');
    assert.equal((await adminUsers.listUsers('inconnu')).length, 0);
    const fiche = await adminUsers.getUser(ID);
    assert.equal(fiche.badges, 1);
    assert.equal(fiche.chaptersRead, 2);
    await adminUsers.suspend(ID, 7, { reason: 'Spam répété' });
    assert.deepEqual(m.saved.ban, { id: ID, hours: 168 });
    await adminUsers.suspend(ID, 0);
    assert.equal(m.saved.ban.hours, 0);
    await assert.rejects(adminUsers.suspend(ID, 3, { reason: 'x1x' }), { status: 400 });
    await assert.rejects(adminUsers.suspend(ID, 7), { status: 400 });
    await assert.rejects(adminUsers.suspend('pas-un-uuid', 7, { reason: 'abc' }), { status: 400 });
    await assert.rejects(adminUsers.getUser('3f1c2a54-9b1e-4c7d-8a21-000000000000'), { status: 404 });
  } finally { m.restore(); }
});

test('octroi d’XP : seulement positif, borné, jamais de retrait', async () => {
  const m = mockProgress();
  try {
    const result = await adminUsers.grantXp(ID, 250);
    assert.equal(result.xp, 350);
    assert.equal(m.saved.state.xp, 350);
    for (const bad of [0, -5, 10001, 1.5, 'abc']) await assert.rejects(adminUsers.grantXp(ID, bad), { status: 400 });
  } finally { m.restore(); }
});

test('sans clé de service Supabase, la gestion des comptes répond 503 explicite', async () => {
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    assert.equal((await fetch(`${base}/api/admin/users`)).status, 401);
    assert.equal((await fetch(`${base}/api/admin/users/${ID}/suspend`, { method: 'POST', body: '{}' })).status, 401);
    const res = await fetch(`${base}/api/admin/users?q=a`, { headers: AUTH });
    assert.equal(res.status, 503);
    const bad = await fetch(`${base}/api/admin/users/${ID}/xp`, { method: 'POST', headers: AUTH, body: JSON.stringify({ amount: -1 }) });
    assert.ok([400, 503].includes(bad.status));
  } finally { server.close(); }
});
