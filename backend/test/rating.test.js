process.env.ADMIN_KV_FILE = require('path').join(require('os').tmpdir(), `akademia-ratingkv-${process.pid}.json`);
delete process.env.SUPABASE_URL; delete process.env.VITE_SUPABASE_URL;
const test = require('node:test');
const assert = require('node:assert/strict');
const kv = require('../services/kvStore');
const rating = require('../services/ratingService');

function reset() {
  kv._clear();
  rating._clearCache();
}

test('notation : entrées invalides refusées', async () => {
  reset();
  await assert.rejects(rating.rate(null, { moduleId: 'reseaux-avances', type: 'chapter', itemId: 'c1', stars: 5 }), { status: 401 });
  await assert.rejects(rating.rate('u1', { moduleId: 'reseaux-avances', type: 'chapitre', itemId: 'c1', stars: 5 }), { status: 400 }, 'type inconnu');
  await assert.rejects(rating.rate('u1', { moduleId: 'reseaux-avances', type: 'chapter', itemId: 'c1', stars: 0 }), { status: 400 }, 'étoiles hors bornes');
  await assert.rejects(rating.rate('u1', { moduleId: 'reseaux-avances', type: 'chapter', itemId: 'c1', stars: 6 }), { status: 400 });
  await assert.rejects(rating.rate('u1', { moduleId: 'reseaux-avances', type: 'chapter', itemId: 'c1', stars: 3.5 }), { status: 400 }, 'pas un entier');
  await assert.rejects(rating.rate('u1', { moduleId: 'un module avec espaces', type: 'chapter', itemId: 'c1', stars: 3 }), { status: 400 });
});

test('notation : moyenne, comptage, et une note par élève qui remplace la précédente', async () => {
  reset();
  const r1 = await rating.rate('u1', { moduleId: 'reseaux-avances', type: 'chapter', itemId: 'c1', stars: 5 });
  assert.deepEqual(r1, { average: 5, count: 1, mine: 5 });
  const r2 = await rating.rate('u2', { moduleId: 'reseaux-avances', type: 'chapter', itemId: 'c1', stars: 3 });
  assert.deepEqual(r2, { average: 4, count: 2, mine: 3 });
  // u1 change d'avis : remplace sa note, ne compte pas comme un second vote
  const r3 = await rating.rate('u1', { moduleId: 'reseaux-avances', type: 'chapter', itemId: 'c1', stars: 1 });
  assert.equal(r3.count, 2, 'toujours deux votants');
  assert.equal(r3.average, 2, '(1 + 3) / 2');

  const s = await rating.summary('reseaux-avances', 'u2');
  assert.deepEqual(s['chapter:c1'], { average: 2, count: 2, mine: 3 });
  const sAnon = await rating.summary('reseaux-avances', null);
  assert.equal(sAnon['chapter:c1'].mine, null, 'sans utilisateur connu, pas de note personnelle');
});

test('notation : les modules et les types de contenu restent isolés', async () => {
  reset();
  await rating.rate('u1', { moduleId: 'reseaux-avances', type: 'chapter', itemId: 'x', stars: 5 });
  await rating.rate('u1', { moduleId: 'reseaux-avances', type: 'formation', itemId: 'x', stars: 2 });
  await rating.rate('u1', { moduleId: 'linux-admin', type: 'chapter', itemId: 'x', stars: 1 });

  const s = await rating.summary('reseaux-avances', 'u1');
  assert.equal(s['chapter:x'].average, 5);
  assert.equal(s['formation:x'].average, 2);
  assert.equal(Object.keys(s).length, 2, 'le contenu du même id dans un autre module ne doit pas apparaître');

  const other = await rating.summary('linux-admin', 'u1');
  assert.equal(other['chapter:x'].average, 1);
});

test('notation : la moyenne survit à un redémarrage du cache (relecture depuis le stockage)', async () => {
  reset();
  await rating.rate('u1', { moduleId: 'reseaux-avances', type: 'quest', itemId: 'q1', stars: 4 });
  rating._clearCache();
  const s = await rating.summary('reseaux-avances', null);
  assert.equal(s['quest:q1'].average, 4);
  assert.equal(s['quest:q1'].count, 1);
});
