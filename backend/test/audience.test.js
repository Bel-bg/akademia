process.env.ADMIN_PASSWORD = 'secret-de-test';
process.env.CONTROLS_FILE = require('path').join(require('os').tmpdir(), `akademia-aud-${process.pid}.json`);
process.env.ADMIN_KV_FILE = require('path').join(require('os').tmpdir(), `akademia-kv-${process.pid}.json`);
delete process.env.SUPABASE_URL; delete process.env.VITE_SUPABASE_URL;
const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../server');
const analytics = require('../services/analyticsService');
const partners = require('../services/partnerService');
const controlService = require('../services/controlService');

const AUTH = { Authorization: 'Bearer secret-de-test', 'Content-Type': 'application/json' };
const UA = 'Mozilla/5.0 (X11; Linux) Chrome/120';
const VALID = { name: 'Banque X', title: 'Compte étudiant', text: 'Ouvre ton compte sans frais.', linkUrl: 'https://exemple.bj/offre', placement: 'accueil' };

test('audience : chemins validés, robots ignorés, visiteurs comptés une seule fois par jour', async () => {
  analytics._reset();
  assert.equal(analytics.cleanPath('/m/asi/lire/ch1?x=1#a'), '/m/asi/lire/ch1');
  assert.equal(analytics.cleanPath('/cours/'), '/cours');
  assert.equal(analytics.cleanPath('javascript:alert(1)'), null);
  assert.equal(analytics.cleanPath('/<script>'), null);
  assert.equal(analytics.cleanPath('/' + 'a'.repeat(200)), null);
  assert.equal(await analytics.record({ path: '/', ip: '1.1.1.1', ua: 'Googlebot/2.1' }), false);
  assert.equal(await analytics.record({ path: '/centre', ip: '1.1.1.1', ua: UA }), false, 'l’administration n’est pas comptée');
  assert.equal(await analytics.record({ path: '/', ip: '1.1.1.1', ua: UA }), true);
  await analytics.record({ path: '/', ip: '1.1.1.1', ua: UA });
  await analytics.record({ path: '/bienvenue', ip: '2.2.2.2', ua: UA });
  const r = await analytics.report(7);
  const today = r.days.at(-1);
  assert.deepEqual({ views: today.views, visitors: today.visitors }, { views: 3, visitors: 2 });
  assert.equal(r.days.length, 7);
  assert.deepEqual(r.topPaths[0], { path: '/', views: 2 });
  assert.ok(!JSON.stringify(r).includes('1.1.1.1'), 'aucune adresse IP dans le rapport');
});

test('campagnes : validation stricte (https, longueurs, emplacement, dates, poids)', async () => {
  partners._reset();
  for (const bad of [{ ...VALID, linkUrl: 'javascript:alert(1)' }, { ...VALID, linkUrl: 'http://exemple.bj' }, { ...VALID, imageUrl: 'ftp://x.bj/i.png' }, { ...VALID, placement: 'quiz' }, { ...VALID, title: '' }, { ...VALID, weight: 99 }, { ...VALID, startsAt: '2026-12-10', endsAt: '2026-12-01' }]) {
    await assert.rejects(partners.create(bad), { status: 400 });
  }
  const c = await partners.create({ ...VALID, text: 'x'.repeat(300) });
  assert.equal(c.text.length, 140);
  assert.deepEqual([c.impressions, c.clicks, c.active], [0, 0, true]);
});

test('affichage : seules les campagnes actives, datées et du bon emplacement ; robots non comptés ; tirage pondéré', async () => {
  partners._reset();
  const now = Date.now();
  const a = await partners.create({ ...VALID, name: 'A' });
  await partners.create({ ...VALID, name: 'B', active: false });
  await partners.create({ ...VALID, name: 'C', endsAt: new Date(now - 86_400_000).toISOString() });
  await partners.create({ ...VALID, name: 'D', startsAt: new Date(now + 86_400_000).toISOString() });
  await partners.create({ ...VALID, name: 'E', placement: 'public' });
  assert.equal((await partners.pick('accueil', { ua: UA })).id, a.id);
  assert.equal(await partners.pick('quiz', { ua: UA }), null);
  await partners.pick('accueil', { ua: 'Googlebot' });
  assert.equal((await partners.list()).find((c) => c.name === 'A').impressions, 1);
  const light = await partners.create({ ...VALID, name: 'L', weight: 1 });
  await partners.update(a.id, { weight: 9 });
  assert.equal((await partners.pick('accueil', { ua: UA, random: () => 0.01 })).id, a.id);
  assert.equal((await partners.pick('accueil', { ua: UA, random: () => 0.999 })).id, light.id);
});

test('clic : compté puis redirigé vers l’adresse https de l’administrateur', async () => {
  partners._reset();
  const c = await partners.create(VALID);
  assert.equal(await partners.click(c.id, { ua: UA }), 'https://exemple.bj/offre');
  assert.equal(await partners.click('inconnu', { ua: UA }), null);
  const row = (await partners.list())[0];
  assert.deepEqual([row.clicks, row.ctr], [1, 0]);
  await partners.update(c.id, { active: false });
  assert.equal(await partners.click(c.id, { ua: UA }), null);
});

test('routes : audience publique sans erreur, administration protégée, redirection de clic', async () => {
  analytics._reset(); partners._reset();
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const hit = await fetch(`${base}/api/analytics/hit`, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8', 'User-Agent': UA }, body: JSON.stringify({ path: '/bienvenue' }) });
    assert.equal(hit.status, 204);
    assert.equal((await fetch(`${base}/api/analytics/hit`, { method: 'POST', headers: { 'Content-Type': 'text/plain', 'User-Agent': UA }, body: 'pas du json' })).status, 204);
    controlService.update({ readOnly: true });
    assert.equal((await fetch(`${base}/api/analytics/hit`, { method: 'POST', headers: { 'Content-Type': 'text/plain', 'User-Agent': UA }, body: '{"path":"/"}' })).status, 204, 'mesure d’audience possible en lecture seule');
    controlService.update({ readOnly: false });
    for (const [m, p] of [['GET', '/admin/analytics'], ['GET', '/admin/partners'], ['POST', '/admin/partners'], ['PATCH', '/admin/partners/x'], ['DELETE', '/admin/partners/x']]) {
      assert.equal((await fetch(`${base}/api${p}`, { method: m })).status, 401, `${m} ${p}`);
    }
    const created = await (await fetch(`${base}/api/admin/partners`, { method: 'POST', headers: AUTH, body: JSON.stringify(VALID) })).json();
    assert.equal((await fetch(`${base}/api/admin/partners`, { method: 'POST', headers: AUTH, body: JSON.stringify({ ...VALID, linkUrl: 'javascript:1' }) })).status, 400);
    const slot = await (await fetch(`${base}/api/partners/slot?placement=accueil`, { headers: { 'User-Agent': UA } })).json();
    assert.equal(slot.partner.id, created.id);
    assert.ok(!('linkUrl' in slot.partner), 'le lien direct n’est jamais exposé : il passe par la redirection comptée');
    assert.equal((await (await fetch(`${base}/api/partners/slot?placement=public`)).json()).partner, null);
    const click = await fetch(`${base}/api/partners/${created.id}/click`, { redirect: 'manual', headers: { 'User-Agent': UA } });
    assert.equal(click.status, 302);
    assert.equal(click.headers.get('location'), 'https://exemple.bj/offre');
    assert.equal((await fetch(`${base}/api/partners/pas-un-uuid/click`, { redirect: 'manual' })).status, 404);
    const report = await (await fetch(`${base}/api/admin/analytics?days=7`, { headers: AUTH })).json();
    assert.equal(report.days.length, 7);
    assert.equal((await fetch(`${base}/api/admin/partners/${created.id}`, { method: 'DELETE', headers: AUTH })).status, 200);
  } finally { server.close(); controlService.update({ readOnly: false }); }
});

test('stockage : reprise automatique après la création de la table, avec diagnostic clair', async () => {
  const kv = require('../services/kvStore');
  const progressService = require('../services/progressService');
  const originals = { cfg: progressService.getSupabaseConfig, req: progressService.supabaseRequest };
  const writes = [];
  let tableExists = false;
  progressService.getSupabaseConfig = () => ({ url: 'https://x.supabase.co', anonKey: 'a', serviceRoleKey: 's' });
  progressService.supabaseRequest = async (url, _t, options = {}) => {
    if (!tableExists) throw new Error('relation "public.admin_kv" does not exist');
    if (options.method === 'POST') writes.push(JSON.parse(options.body).key);
    return [];
  };
  const realNow = Date.now;
  try {
    kv._clear();
    await kv.set('partners', [{ id: 'p1' }]);
    assert.equal(kv.status().persistent, false);
    assert.match(kv.status().reason, /admin_kv/);
    tableExists = true;
    await kv.probe();
    assert.equal(kv.status().persistent, true, 'dès que la table existe, plus besoin de redémarrer le serveur');
    assert.deepEqual(writes, ['partners'], 'ce qui était en mémoire est réécrit dans Supabase');
    progressService.getSupabaseConfig = () => ({ url: 'https://x.supabase.co', anonKey: 'a', serviceRoleKey: null });
    assert.match(kv.status().reason, /SUPABASE_SERVICE_ROLE_KEY/);
  } finally {
    Date.now = realNow;
    progressService.getSupabaseConfig = originals.cfg;
    progressService.supabaseRequest = originals.req;
    kv._clear();
  }
});
