process.env.ADMIN_PASSWORD = 'secret-de-test';
process.env.CONTROLS_FILE = require('path').join(require('os').tmpdir(), `akademia-controls-${process.pid}.json`);
const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../server');
const controlService = require('../services/controlService');

const AUTH = { Authorization: 'Bearer secret-de-test', 'Content-Type': 'application/json' };

async function withServer(fn) {
  const server = app.listen(0);
  try {
    await fn(`http://127.0.0.1:${server.address().port}`);
  } finally {
    server.close();
    controlService.update({ maintenance: false, readOnly: false, signupsOpen: true, banner: '', xpMultiplier: 1, leaderboardFrozen: false, urgentMessage: null });
  }
}

test('les contrôles exigent le mot de passe administrateur', async () => {
  await withServer(async (base) => {
    assert.equal((await fetch(`${base}/api/admin/controls`)).status, 401);
    assert.equal((await fetch(`${base}/api/admin/controls`, { method: 'PATCH', body: '{}' })).status, 401);
    assert.equal((await fetch(`${base}/api/admin/broadcast`, { method: 'POST', body: '{}' })).status, 401);
  });
});

test('PATCH valide les contrôles, journalise et refuse les clés inconnues', async () => {
  await withServer(async (base) => {
    const bad = await fetch(`${base}/api/admin/controls`, { method: 'PATCH', headers: AUTH, body: JSON.stringify({ isAdmin: true }) });
    assert.equal(bad.status, 400);
    const ok = await fetch(`${base}/api/admin/controls`, { method: 'PATCH', headers: AUTH, body: JSON.stringify({ banner: '  Maintenance ce soir  ' }) });
    assert.equal(ok.status, 200);
    const data = await ok.json();
    assert.equal(data.controls.banner, 'Maintenance ce soir');
    assert.match(data.audit[0].detail, /Bannière publiée/);
    const status = await (await fetch(`${base}/api/status`)).json();
    assert.deepEqual(Object.keys(status).sort(), ['banner', 'maintenance', 'readOnly', 'signupsOpen', 'urgentMessage', 'xpBoost']);
  });
});

test('message urgent : diffusion, apparition dans /api/status, puis retrait', async () => {
  await withServer(async (base) => {
    const sent = await fetch(`${base}/api/admin/controls`, { method: 'PATCH', headers: AUTH, body: JSON.stringify({ urgentMessage: '  Épreuve surprise annulée  ' }) });
    assert.equal(sent.status, 200);
    const data = await sent.json();
    assert.equal(data.controls.urgentMessage.text, 'Épreuve surprise annulée');
    assert.ok(data.controls.urgentMessage.id);
    assert.match(data.audit[0].detail, /Message urgent diffusé/);
    const status = await (await fetch(`${base}/api/status`)).json();
    assert.equal(status.urgentMessage.text, 'Épreuve surprise annulée');
    const cleared = await fetch(`${base}/api/admin/controls`, { method: 'PATCH', headers: AUTH, body: JSON.stringify({ urgentMessage: null }) });
    assert.equal((await cleared.json()).controls.urgentMessage, null);
  });
});

test('maintenance : tout est refusé (503) sauf la santé, l’état public et l’administration', async () => {
  await withServer(async (base) => {
    controlService.update({ maintenance: true });
    const cursus = await fetch(`${base}/api/cursus`);
    assert.equal(cursus.status, 503);
    assert.equal((await cursus.json()).maintenance, true);
    assert.equal((await fetch(`${base}/api/health`)).status, 200);
    assert.equal((await fetch(`${base}/api/status`)).status, 200);
    assert.equal((await fetch(`${base}/api/admin/controls`, { headers: AUTH })).status, 200);
  });
});

test('lecture seule : les écritures sont refusées mais la lecture et la connexion restent possibles', async () => {
  await withServer(async (base) => {
    controlService.update({ readOnly: true });
    assert.equal((await fetch(`${base}/api/cursus`)).status, 200);
    const write = await fetch(`${base}/api/progress/actions`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    assert.equal(write.status, 503);
    const signin = await fetch(`${base}/api/auth/signin`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    assert.notEqual(signin.status, 503);
  });
});

test('inscriptions fermées : POST /api/auth/signup renvoie 403', async () => {
  await withServer(async (base) => {
    controlService.update({ signupsOpen: false });
    const res = await fetch(`${base}/api/auth/signup`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    assert.equal(res.status, 403);
  });
});

test('diffusion : titre et message obligatoires', async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/api/admin/broadcast`, { method: 'POST', headers: AUTH, body: JSON.stringify({ title: 'Salut' }) });
    assert.equal(res.status, 400);
  });
});
