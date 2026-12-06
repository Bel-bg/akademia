process.env.ADMIN_PASSWORD = 'secret-de-test';
process.env.CONTROLS_FILE = require('path').join(require('os').tmpdir(), `akademia-act-c-${process.pid}.json`);
process.env.ADMIN_KV_FILE = require('path').join(require('os').tmpdir(), `akademia-act-kv-${process.pid}.json`);
const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../server');
const activity = require('../services/activityService');
const controlService = require('../services/controlService');
const progressService = require('../services/progressService');
const adminUsers = require('../services/adminUserService');

const U1 = '3f1c2a54-9b1e-4c7d-8a21-0000000000a1';
const U2 = '3f1c2a54-9b1e-4c7d-8a21-0000000000a2';
const AUTH = { Authorization: 'Bearer secret-de-test', 'Content-Type': 'application/json' };
const iso = (msAgo = 0) => new Date(Date.now() - msAgo).toISOString();

test('visites : chemins et durées validés, durée plafonnée, heure suspecte remplacée', () => {
  const now = Date.now();
  assert.equal(activity.cleanVisit({ path: '/centre', seconds: 30 }, now), null, 'l’administration n’est jamais journalisée');
  assert.equal(activity.cleanVisit({ path: '/profil', seconds: 1 }, now), null, 'trop court pour être une visite');
  assert.equal(activity.cleanVisit({ path: 'javascript:1', seconds: 30 }, now), null);
  assert.equal(activity.cleanVisit({ path: '/profil', seconds: 'abc' }, now), null);
  assert.equal(activity.cleanVisit({ path: '/profil', seconds: 99999 }, now).s, activity.MAX_SECONDS);
  const future = activity.cleanVisit({ path: '/profil', seconds: 20, at: new Date(now + 3600_000).toISOString() }, now);
  assert.ok(Date.parse(future.t) <= now, 'une heure dans le futur est rejetée');
  const ok = activity.cleanVisit({ path: '/m/asi/lire/ch1?x=1', seconds: 42, at: iso(60_000) }, now);
  assert.deepEqual([ok.p, ok.s], ['/m/asi/lire/ch1', 42]);
});

test('journal : enregistrement, relecture, aperçu par compte et pages les plus longues', async () => {
  activity._reset();
  await activity.record(U1, [{ path: '/', seconds: 30, at: iso(600_000) }, { path: '/m/asi/lire/ch1', seconds: 300, at: iso(500_000) }, { path: '/', seconds: 20, at: iso(100_000) }, { path: '/centre', seconds: 50 }]);
  await activity.record(U2, [{ path: '/classement', seconds: 15, at: iso(50_000) }]);
  const journal = await activity.journal(U1, 7);
  assert.deepEqual(journal.totals, { seconds: 350, visits: 3, activeDays: 1 });
  assert.deepEqual(journal.days[0].entries.map((e) => e.path), ['/', '/m/asi/lire/ch1', '/'], 'ordre chronologique');
  assert.deepEqual(journal.topPages[0], { path: '/m/asi/lire/ch1', seconds: 300 });
  const accounts = await activity.overview(7);
  assert.equal(accounts.length, 2);
  assert.deepEqual([accounts[0].userId, accounts[0].visits, accounts[1].seconds], [U2, 1, 350], 'le plus récemment actif en premier');
  assert.equal((await activity.journal('3f1c2a54-9b1e-4c7d-8a21-0000000000ff', 7)).totals.visits, 0);
});

test('journal : conservé après vidage du tampon, plafonné par jour, supprimé avec le compte', async () => {
  activity._reset();
  await activity.record(U1, [{ path: '/', seconds: 30, at: iso(1000) }]);
  await activity.flush();
  assert.equal((await activity.journal(U1, 3)).totals.visits, 1);
  const many = Array.from({ length: 50 }, (_, i) => ({ path: `/p${i}`, seconds: 5, at: iso(1000) }));
  for (let i = 0; i < 12; i += 1) await activity.record(U2, many);
  assert.equal((await activity.journal(U2, 3)).totals.visits, 500, 'maximum 500 visites par compte et par jour');
  assert.ok((await activity.purgeUser(U1)) >= 1);
  assert.equal((await activity.journal(U1, 3)).totals.visits, 0);
  assert.equal((await activity.overview(3)).some((a) => a.userId === U1), false, 'plus de trace dans l’index non plus');
});

test('routes : le compte vient du jeton, pas de la requête ; administration protégée', async () => {
  activity._reset();
  const m = { verifyAccessToken: progressService.verifyAccessToken, listUsersForAdmin: progressService.listUsersForAdmin };
  progressService.verifyAccessToken = async (t) => (t === 'tok' ? { id: U1, email: 'a@x.bj' } : null);
  progressService.listUsersForAdmin = async () => [{ id: U1, username: 'awa', email: 'a@x.bj' }];
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  const bearer = { Authorization: 'Bearer tok', 'Content-Type': 'application/json' };
  const body = JSON.stringify({ userId: U2, visits: [{ path: '/profil', seconds: 61, at: iso(70_000), userId: U2 }, { path: '/centre', seconds: 40 }] });
  try {
    assert.equal((await fetch(`${base}/api/me/activity`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body })).status, 401);
    assert.equal((await fetch(`${base}/api/me/activity`, { method: 'POST', headers: bearer, body })).status, 204);
    controlService.update({ readOnly: true });
    assert.equal((await fetch(`${base}/api/me/activity`, { method: 'POST', headers: bearer, body: JSON.stringify({ visits: [{ path: '/', seconds: 10 }] }) })).status, 204, 'possible en lecture seule');
    controlService.update({ readOnly: false });
    assert.equal((await fetch(`${base}/api/admin/activity`)).status, 401);
    assert.equal((await fetch(`${base}/api/admin/activity/${U1}`)).status, 401);
    const list = await (await fetch(`${base}/api/admin/activity?days=7`, { headers: AUTH })).json();
    assert.deepEqual(list.accounts.map((a) => [a.userId, a.username, a.visits]), [[U1, 'awa', 2]], 'activité attribuée au compte du jeton, pas à celui du corps');
    const journal = await (await fetch(`${base}/api/admin/activity/${U1}?days=7`, { headers: AUTH })).json();
    assert.equal(journal.account.username, 'awa');
    assert.equal(journal.totals.seconds, 71);
    assert.equal((await fetch(`${base}/api/admin/activity/pas-un-uuid`, { headers: AUTH })).status, 400);
  } finally { server.close(); controlService.update({ readOnly: false }); Object.assign(progressService, m); }
});

test('suppression d’un compte : son journal est effacé', async () => {
  activity._reset();
  await activity.record(U1, [{ path: '/', seconds: 30, at: iso(1000) }]);
  const originals = { list: progressService.listUsersForAdmin, del: progressService.deleteAuthUser };
  progressService.listUsersForAdmin = async () => [{ id: U1, username: 'awa', email: null }];
  progressService.deleteAuthUser = async () => {};
  try {
    await adminUsers.deleteUser(U1, 'awa');
    await new Promise((r) => setTimeout(r, 100));
    assert.equal((await activity.journal(U1, 3)).totals.visits, 0);
  } finally { Object.assign(progressService, { listUsersForAdmin: originals.list, deleteAuthUser: originals.del }); }
});
