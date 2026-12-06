process.env.ADMIN_PASSWORD = 'secret-de-test';
process.env.CONTROLS_FILE = require('path').join(require('os').tmpdir(), `akademia-accounts-${process.pid}.json`);
const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../server');
const progressService = require('../services/progressService');
const progression = require('../services/progressionService');
const notificationService = require('../services/notificationService');
const adminUsers = require('../services/adminUserService');

const id = (n) => `3f1c2a54-9b1e-4c7d-8a21-${String(n).padStart(12, '0')}`;
const AUTH = { Authorization: 'Bearer secret-de-test', 'Content-Type': 'application/json' };
const future = new Date(Date.now() + 86_400_000).toISOString();
const USERS = [
  { id: id(1), username: 'awa', email: 'awa@x.bj', programme: 'IG', annee: 3, xp: 500, level: 5, streak: 4, createdAt: '2026-01-02T00:00:00Z', bannedUntil: null, state: {} },
  { id: id(2), username: 'koffi', email: 'koffi@x.bj', programme: 'GRH', annee: 2, xp: 900, level: 8, streak: 1, createdAt: '2026-03-02T00:00:00Z', bannedUntil: future, state: {} },
  { id: id(3), username: '=cmd', email: 'evil@x.bj', programme: 'IG', annee: 3, xp: 50, level: 1, streak: 0, createdAt: '2026-02-02T00:00:00Z', bannedUntil: null, state: {} },
];

function mock(extra = {}) {
  const calls = {};
  const originals = {};
  const fakes = {
    listUsersForAdmin: async () => USERS,
    setUserBan: async (uid, hours, moderation) => { (calls.bans ||= []).push([uid, hours, moderation]); },
    setUserModeration: async (uid, moderation) => { calls.moderation = [uid, moderation]; },
    updateProfile: async (_t, uid, patch) => { calls.profile = [uid, patch]; },
    requestPasswordReset: async (email) => { calls.reset = email; },
    deleteAuthUser: async (uid) => { calls.deleted = uid; },
    loadProgress: async () => ({ ...progression.defaultState(), xp: 300 }),
    saveProgress: async (_t, uid, state) => { (calls.saved ||= []).push([uid, state]); return state; },
    ...extra,
  };
  for (const [k, v] of Object.entries(fakes)) { originals[k] = progressService[k]; progressService[k] = v; }
  const notif = notificationService.notifyUsers;
  notificationService.notifyUsers = async (ids, msg) => { calls.notified = [ids, msg]; return { inbox: ids.length, push: 0 }; };
  return { calls, restore: () => { Object.assign(progressService, originals); notificationService.notifyUsers = notif; } };
}

test('liste complète : filtres, tri, pagination et compteurs', async () => {
  const m = mock();
  try {
    const all = await adminUsers.queryUsers({});
    assert.equal(all.total, 3);
    assert.deepEqual(all.users.map((u) => u.username), ['koffi', 'awa', '=cmd']);
    assert.deepEqual(all.counts, { all: 3, suspended: 1, banned: 0 });
    assert.ok(all.programmes.length >= 2);
    assert.equal((await adminUsers.queryUsers({ status: 'suspended' })).users[0].username, 'koffi');
    assert.equal((await adminUsers.queryUsers({ status: 'active' })).total, 2);
    assert.equal((await adminUsers.queryUsers({ programme: 'GRH' })).total, 1);
    assert.equal((await adminUsers.queryUsers({ annee: 3 })).total, 2);
    assert.deepEqual((await adminUsers.queryUsers({ sort: 'username', order: 'asc' })).users.map((u) => u.username), ['=cmd', 'awa', 'koffi']);
    const page = await adminUsers.queryUsers({ pageSize: 5, page: 99 });
    assert.equal(page.page, 1);
  } finally { m.restore(); }
});

test('profil : validation du programme et de l’année, puis mise à jour', async () => {
  const m = mock();
  try {
    await assert.rejects(adminUsers.updateProfile(id(1), { programme: 'XXX' }), { status: 400 });
    await assert.rejects(adminUsers.updateProfile(id(1), { annee: 9 }), { status: 400 });
    await assert.rejects(adminUsers.updateProfile(id(1), {}), { status: 400 });
    await adminUsers.updateProfile(id(1), { username: ' awa2 ', programme: 'GRH' });
    assert.deepEqual(m.calls.profile, [id(1), { username: 'awa2', programme: 'GRH' }]);
  } finally { m.restore(); }
});

test('réinitialisation de progression, e-mail de mot de passe et message individuel', async () => {
  const m = mock();
  try {
    const r = await adminUsers.resetProgress(id(1));
    assert.equal(r.xp, 0);
    assert.equal(m.calls.saved[0][1].xp, 0);
    await adminUsers.sendPasswordReset(id(1));
    assert.equal(m.calls.reset, 'awa@x.bj');
    await adminUsers.notifyUser(id(1), { title: 'Salut', body: 'Bienvenue', url: '//evil.com' });
    assert.equal(m.calls.notified[1].url, '/');
    await assert.rejects(adminUsers.notifyUser(id(1), { title: 'Seul' }), { status: 400 });
  } finally { m.restore(); }
});

test('suppression : le pseudo exact est exigé', async () => {
  const m = mock();
  try {
    await assert.rejects(adminUsers.deleteUser(id(1), 'autre'), { status: 400 });
    assert.equal(m.calls.deleted, undefined);
    await adminUsers.deleteUser(id(1), 'awa');
    assert.equal(m.calls.deleted, id(1));
    await assert.rejects(adminUsers.deleteUser('3f1c2a54-9b1e-4c7d-8a21-0000000000ff', 'x'), { status: 404 });
  } finally { m.restore(); }
});

test('actions groupées : bornées, validées et tolérantes aux échecs', async () => {
  const m = mock({ setUserBan: async (uid) => { if (uid === id(3)) throw new Error('boom'); } });
  try {
    const res = await adminUsers.bulk([id(1), id(2), id(3), id(1)], 'suspend', { days: 7, reason: 'Insultes' });
    assert.deepEqual({ requested: res.requested, done: res.done, failed: res.failed.length }, { requested: 3, done: 2, failed: 1 });
    await assert.rejects(adminUsers.bulk([], 'suspend', { days: 7, reason: 'abc' }), { status: 400 });
    await assert.rejects(adminUsers.bulk([id(1)], 'suspend', { days: 7 }), { status: 400 });
    await assert.rejects(adminUsers.bulk([id(1)], 'warn', {}), { status: 400 });
    await assert.rejects(adminUsers.bulk([id(1)], 'delete', {}), { status: 400 });
    await assert.rejects(adminUsers.bulk(['pas-un-uuid'], 'unsuspend', {}), { status: 400 });
    await assert.rejects(adminUsers.bulk([id(1)], 'xp', { amount: 0 }), { status: 400 });
    await assert.rejects(adminUsers.bulk(Array.from({ length: 51 }, (_, i) => id(i + 1)), 'unsuspend', {}), { status: 400 });
    const xp = await adminUsers.bulk([id(1), id(2)], 'xp', { amount: 50 });
    assert.equal(xp.done, 2);
  } finally { m.restore(); }
});

test('export CSV : neutralise les formules et échappe les guillemets', async () => {
  assert.equal(adminUsers.csvCell('=1+1'), "'=1+1");
  assert.equal(adminUsers.csvCell('a"b'), '"a""b"');
  assert.equal(adminUsers.csvCell(null), '');
  const m = mock();
  try {
    const csv = await adminUsers.exportCsv();
    assert.ok(csv.startsWith('\ufeffid,pseudo'));
    assert.ok(csv.includes("'=cmd"));
    assert.equal(csv.trim().split('\n').length, 4);
  } finally { m.restore(); }
});

test('routes de gestion des comptes : authentification obligatoire', async () => {
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    for (const [method, path] of [['GET', '/users/export.csv'], ['POST', '/users/bulk'], ['PATCH', `/users/${id(1)}`], ['DELETE', `/users/${id(1)}`], ['POST', `/users/${id(1)}/reset-progress`], ['POST', `/users/${id(1)}/password-reset`], ['POST', `/users/${id(1)}/notify`]]) {
      assert.equal((await fetch(`${base}/api/admin${path}`, { method })).status, 401, `${method} ${path}`);
    }
    assert.equal((await fetch(`${base}/api/admin/users/export.csv`, { headers: AUTH })).status, 503);
  } finally { server.close(); }
});

test('avertissements : motif obligatoire, dossier conservé, notification envoyée, escalade conseillée au 3e', async () => {
  const m = mock();
  try {
    await assert.rejects(adminUsers.warn(id(1), ' '), { status: 400 });
    const first = await adminUsers.warn(id(1), '  Propos   déplacés dans la messagerie ');
    assert.deepEqual({ count: first.count, escalate: first.escalate }, { count: 1, escalate: false });
    const saved = m.calls.moderation[1].warnings[0];
    assert.equal(saved.reason, 'Propos déplacés dans la messagerie');
    assert.equal(saved.ackAt, null);
    assert.match(saved.id, /^[0-9a-f-]{36}$/);
    assert.equal(m.calls.notified, undefined, 'un avertissement ne passe pas par les notifications');
    USERS[0].moderation = { warnings: [{ at: 'a', reason: 'un' }, { at: 'b', reason: 'deux' }] };
    assert.equal((await adminUsers.warn(id(1), 'troisième')).escalate, true);
    assert.equal((await adminUsers.queryUsers({})).users.find((u) => u.id === id(1)).warnings, 2);
    assert.equal((await adminUsers.getUser(id(1))).warningList[0].reason, 'deux');
    await adminUsers.clearWarnings(id(1));
    assert.deepEqual(m.calls.moderation[1].warnings, []);
  } finally { delete USERS[0].moderation; m.restore(); }
});

test('bannissement définitif et suspension : statuts distincts, motifs conservés, levée possible', async () => {
  const m = mock();
  try {
    await assert.rejects(adminUsers.ban(id(1), ''), { status: 400 });
    const banned = await adminUsers.ban(id(1), 'Harcèlement');
    assert.equal(banned.status, 'banned');
    const [, hours, moderation] = m.calls.bans.at(-1);
    assert.ok(hours > 24 * 365 * 50);
    assert.equal(moderation.ban.reason, 'Harcèlement');
    assert.equal(moderation.suspension, null);
    const temp = await adminUsers.suspend(id(1), 7, { reason: 'Spam' });
    assert.equal(temp.status, 'suspended');
    assert.equal(m.calls.bans.at(-1)[2].suspension.reason, 'Spam');
    assert.equal(m.calls.bans.at(-1)[2].ban, null);
    await adminUsers.suspend(id(1), 0);
    assert.deepEqual([m.calls.bans.at(-1)[1], m.calls.bans.at(-1)[2].ban, m.calls.bans.at(-1)[2].suspension], [0, null, null]);
    const list = await adminUsers.queryUsers({});
    assert.equal(list.users.find((u) => u.id === id(2)).status, 'suspended');
    assert.deepEqual(list.counts, { all: 3, suspended: 1, banned: 0 });
    assert.equal((await adminUsers.queryUsers({ status: 'banned' })).total, 0);
  } finally { m.restore(); }
});

test('statut « banni » reconnu depuis Supabase (date très lointaine ou motif de bannissement)', async () => {
  const far = new Date(Date.now() + 100 * 365 * 24 * 3600 * 1000).toISOString();
  const m = mock({ listUsersForAdmin: async () => [{ ...USERS[0], bannedUntil: far }, { ...USERS[2], bannedUntil: future, moderation: { ban: { at: 'x', reason: 'r' } } }] });
  try {
    const r = await adminUsers.queryUsers({ status: 'banned' });
    assert.equal(r.total, 2);
  } finally { m.restore(); }
});

const warnedUser = (warnings) => ({ id: id(1), moderation: { warnings } });
const WARNINGS = [
  { id: 'w1', at: '2026-12-01T10:00:00Z', reason: 'Spam', ackAt: '2026-12-02T10:00:00Z' },
  { id: 'w2', at: '2026-12-04T10:00:00Z', reason: 'Propos déplacés', ackAt: null },
  { at: '2026-12-05T10:00:00Z', reason: 'Ancien format sans id', ackAt: null },
];

test('l’élève ne voit que ses avertissements non confirmés', () => {
  const warningService = require('../services/warningService');
  assert.deepEqual(warningService.pending({ warnings: WARNINGS }).map((w) => w.id), ['w2', '2026-12-05T10:00:00Z']);
  assert.deepEqual(warningService.pending(null), []);
  assert.deepEqual(warningService.pending({}), []);
});

test('confirmation d’un avertissement : seuls ceux demandés sont marqués, rien n’est écrit sans changement', async () => {
  const warningService = require('../services/warningService');
  const m = mock();
  try {
    const left = await warningService.acknowledge(id(1), { warnings: WARNINGS }, ['w2']);
    assert.deepEqual(left.map((w) => w.id), ['2026-12-05T10:00:00Z']);
    const written = m.calls.moderation[1].warnings;
    assert.ok(written.find((w) => w.id === 'w2').ackAt);
    assert.equal(written.find((w) => w.id === 'w1').ackAt, '2026-12-02T10:00:00Z');
    delete m.calls.moderation;
    assert.deepEqual(await warningService.acknowledge(id(1), { warnings: WARNINGS }, ['inconnu']), pendingIds(WARNINGS));
    assert.equal(m.calls.moderation, undefined);
    assert.deepEqual(await warningService.acknowledge(id(1), { warnings: WARNINGS }), []);
  } finally { m.restore(); }
});
function pendingIds(w) { return require('../services/warningService').pending({ warnings: w }); }

test('routes /api/me/warnings : réservées à l’élève connecté, lecture puis confirmation', async () => {
  const m = mock({ verifyAccessToken: async (token) => (token === 'tok' ? warnedUser(WARNINGS) : null) });
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  const bearer = { Authorization: 'Bearer tok', 'Content-Type': 'application/json' };
  try {
    assert.equal((await fetch(`${base}/api/me/warnings`)).status, 401);
    assert.equal((await fetch(`${base}/api/me/warnings`, { headers: { Authorization: 'Bearer faux' } })).status, 401);
    const list = await (await fetch(`${base}/api/me/warnings`, { headers: bearer })).json();
    assert.deepEqual(list.warnings.map((w) => w.reason), ['Propos déplacés', 'Ancien format sans id']);
    assert.ok(!('moderation' in list), 'le dossier brut n’est jamais exposé');
    const ack = await fetch(`${base}/api/me/warnings/ack`, { method: 'POST', headers: bearer, body: JSON.stringify({ ids: ['w2'] }) });
    assert.equal(ack.status, 200);
    assert.equal((await ack.json()).warnings.length, 1);
  } finally { server.close(); m.restore(); }
});

test('lecture seule : la confirmation d’un avertissement reste possible', async () => {
  const controlService = require('../services/controlService');
  const m = mock({ verifyAccessToken: async () => warnedUser(WARNINGS) });
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    controlService.update({ readOnly: true });
    const ack = await fetch(`${base}/api/me/warnings/ack`, { method: 'POST', headers: { Authorization: 'Bearer x', 'Content-Type': 'application/json' }, body: '{}' });
    assert.equal(ack.status, 200);
  } finally { controlService.update({ readOnly: false }); server.close(); m.restore(); }
});
