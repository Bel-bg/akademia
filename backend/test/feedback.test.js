process.env.ADMIN_PASSWORD = 'secret-de-test';
process.env.CONTROLS_FILE = require('path').join(require('os').tmpdir(), `akademia-fb-${process.pid}.json`);
process.env.ADMIN_KV_FILE = require('path').join(require('os').tmpdir(), `akademia-fbkv-${process.pid}.json`);
delete process.env.SUPABASE_URL; delete process.env.VITE_SUPABASE_URL;
const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../server');
const feedback = require('../services/feedbackService');

const AUTH = { Authorization: 'Bearer secret-de-test', 'Content-Type': 'application/json' };
const JSON_HEADERS = { 'Content-Type': 'application/json' };
const GOOD = { message: 'J’aimerais pouvoir télécharger les cours en PDF pour réviser hors connexion.', category: 'idee', path: '/m/asi' };

test('proposition : texte nettoyé, longueur, catégorie, e-mail et doublons contrôlés', async () => {
  feedback._reset();
  await assert.rejects(feedback.submit({ message: 'court' }), { status: 400 });
  await assert.rejects(feedback.submit({ ...GOOD, contact: 'pas-un-email' }), { status: 400 });
  const ok = await feedback.submit({ ...GOOD, message: `  ${GOOD.message}\u0007  `, category: 'inconnue', contact: 'amina@exemple.bj', path: '/m/asi?x=1' });
  assert.equal(ok.received, true);
  const { items } = await feedback.list({});
  assert.equal(items.length, 1);
  assert.equal(items[0].message, GOOD.message, 'espaces et caractères de contrôle retirés');
  assert.equal(items[0].category, 'idee', 'catégorie inconnue ramenée à « idée »');
  assert.equal(items[0].path, '/m/asi');
  assert.equal(items[0].status, 'new');
  assert.equal(items[0].user, null);
  await feedback.submit({ ...GOOD, message: GOOD.message });
  assert.equal((await feedback.list({})).total, 1, 'même message envoyé deux fois de suite : une seule trace');
  assert.equal((await feedback.submit({ ...GOOD, website: 'http://spam.example' })).id, null, 'champ piège rempli : ignoré');
  assert.equal((await feedback.list({})).total, 1);
  const long = await feedback.submit({ message: 'x'.repeat(5000) });
  assert.equal((await feedback.find(long.id)).message.length, feedback.MAX_MESSAGE);
});

test('proposition : rattachée au compte quand il est connu, filtres et recherche sans accents', async () => {
  feedback._reset();
  await feedback.submit({ message: 'Un mode sombre plus doux serait agréable le soir.', category: 'amelioration' }, { user: { id: 'u1', username: 'Édem' } });
  await feedback.submit({ message: 'Le quiz de réseaux plante parfois sur mobile.', category: 'souci' });
  const all = await feedback.list({});
  assert.equal(all.counts.new, 2);
  assert.equal(all.items.find((i) => i.user)?.user.username, 'Édem');
  assert.equal((await feedback.list({ category: 'souci' })).total, 1);
  assert.equal((await feedback.list({ q: 'edem' })).total, 1, 'recherche insensible aux accents et sur le pseudo');
  const first = all.items[0];
  await feedback.update(first.id, { status: 'planned', note: 'À prévoir pour la v1.60' });
  assert.equal((await feedback.list({ status: 'planned' })).total, 1);
  assert.equal((await feedback.list({ status: 'open' })).total, 2, '« à traiter » regroupe nouveau, lu et prévu');
  await assert.rejects(feedback.update(first.id, { status: 'nimporte' }), { status: 400 });
  await assert.rejects(feedback.update('inconnu', { status: 'read' }), { status: 404 });
  await feedback.remove(first.id);
  assert.equal((await feedback.list({})).total, 1);
});

test('bandeau : désactivable depuis le Centre de contrôle, et les envois sont alors refusés', async () => {
  feedback._reset();
  assert.equal(await feedback.isEnabled(), true, 'actif par défaut');
  await feedback.setEnabled(false);
  assert.equal(await feedback.isEnabled(), false);
  await assert.rejects(feedback.submit(GOOD), { status: 403 });
  await assert.rejects(feedback.setEnabled('oui'), { status: 400 });
  await feedback.setEnabled(true);
  await feedback.submit(GOOD);
});

test('liste publique : seules les idées/améliorations visibles, triées par votes, anonymisées', async () => {
  feedback._reset();
  const idee = await feedback.submit({ message: 'Pouvoir télécharger les cours en PDF pour les lire hors connexion.', category: 'idee', path: '/m/asi' }, { user: { id: 'eleve-1', username: 'Amina' } });
  const souci = await feedback.submit({ message: 'Le quiz du chapitre 2 affiche une mauvaise réponse comme correcte.', category: 'souci', path: '/m/asi' });
  const amelio = await feedback.submit({ message: 'Agrandir un peu la police des exercices sur mobile.', category: 'amelioration', path: '/m/asi' });

  await feedback.vote(idee.id, 'u1');
  await feedback.vote(idee.id, 'u2');
  await feedback.vote(amelio.id, 'u3');

  const pub = await feedback.listPublic({ userId: 'u2' });
  assert.equal(pub.length, 2, 'le souci privé ne doit pas apparaître publiquement');
  assert.equal(pub[0].id, idee.id, 'la plus votée en tête');
  assert.equal(pub[0].votes, 2);
  assert.equal(pub[0].mine, true, 'u2 a déjà voté pour celle-ci');
  assert.equal(pub[0].username, 'Amina');
  assert.equal(pub[1].id, amelio.id);
  assert.equal(pub[1].mine, false);
  assert.equal(pub.some((i) => i.id === souci.id), false);

  // Un deuxième appel de vote retire le vote (bascule)
  const toggled = await feedback.vote(idee.id, 'u1');
  assert.deepEqual(toggled, { votes: 1, mine: false });
  await assert.rejects(feedback.vote('id-inexistant', 'u1'), { status: 404 });
  await assert.rejects(feedback.vote(souci.id, 'u1'), { status: 404 }, 'on ne peut pas voter pour un souci non public');
  await assert.rejects(feedback.vote(idee.id, null), { status: 401 });
});

test('routes : envoi public, administration protégée, interrupteur et suppression', async () => {
  feedback._reset();
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    assert.deepEqual(await (await fetch(`${base}/api/feedback/config`)).json(), { enabled: true });
    const sent = await fetch(`${base}/api/feedback`, { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify(GOOD) });
    assert.equal(sent.status, 201);
    const publicList = await (await fetch(`${base}/api/feedback/public`)).json();
    assert.equal(publicList.length, 1, 'la proposition « idee » qui vient d’être envoyée est publique');
    assert.equal(publicList[0].votes, 0);
    assert.equal((await fetch(`${base}/api/feedback/${publicList[0].id}/vote`, { method: 'POST' })).status, 401, 'voter exige d’être connecté');
    const bad = await fetch(`${base}/api/feedback`, { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify({ message: 'trop peu' }) });
    assert.equal(bad.status, 400);
    assert.match((await bad.json()).error, /un peu plus/);
    for (const [m, p] of [['GET', '/admin/feedback'], ['GET', '/admin/feedback/summary'], ['PATCH', '/admin/feedback/settings'], ['PATCH', '/admin/feedback/x'], ['DELETE', '/admin/feedback/x'], ['POST', '/admin/feedback/x/reply']]) {
      assert.equal((await fetch(`${base}/api${p}`, { method: m })).status, 401, `${m} ${p}`);
    }
    const list = await (await fetch(`${base}/api/admin/feedback`, { headers: AUTH })).json();
    assert.equal(list.total, 1);
    assert.equal(list.counts.new, 1);
    assert.equal(list.settings.enabled, true);
    const id = list.items[0].id;
    const read = await (await fetch(`${base}/api/admin/feedback/${id}`, { method: 'PATCH', headers: AUTH, body: JSON.stringify({ status: 'read' }) })).json();
    assert.equal(read.status, 'read');
    assert.equal((await (await fetch(`${base}/api/admin/feedback/summary`, { headers: AUTH })).json()).counts.new, 0);
    const reply = await fetch(`${base}/api/admin/feedback/${id}/reply`, { method: 'POST', headers: AUTH, body: JSON.stringify({ message: 'Merci beaucoup !' }) });
    assert.equal(reply.status, 400, 'visiteur sans compte : pas de réponse possible');
    const off = await fetch(`${base}/api/admin/feedback/settings`, { method: 'PATCH', headers: AUTH, body: JSON.stringify({ enabled: false }) });
    assert.deepEqual(await off.json(), { enabled: false });
    assert.deepEqual(await (await fetch(`${base}/api/feedback/config`)).json(), { enabled: false });
    assert.equal((await fetch(`${base}/api/feedback`, { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify(GOOD) })).status, 403);
    assert.equal((await fetch(`${base}/api/admin/feedback/${id}`, { method: 'DELETE', headers: AUTH })).status, 200);
    assert.equal((await (await fetch(`${base}/api/admin/feedback`, { headers: AUTH })).json()).total, 0);
  } finally {
    server.close();
  }
});
