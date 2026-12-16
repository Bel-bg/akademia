process.env.ADMIN_PASSWORD = 'secret-de-test-hardening';
process.env.CONTROLS_FILE = require('path').join(require('os').tmpdir(), `akademia-controls-hardening-${process.pid}.json`);
delete process.env.SUPABASE_URL;
delete process.env.VITE_SUPABASE_URL;
delete process.env.SUPABASE_ANON_KEY;
delete process.env.VITE_SUPABASE_ANON_KEY;
delete process.env.ADMIN_TOTP_SECRET;

const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../server');
const adminAuth = require('../services/adminAuthService');
const progressStore = require('../services/progressService');
const pushService = require('../services/pushService');
const progression = require('../services/progressionService');
const content = require('../services/contentService');

const TOTP_SECRET = 'JBSWY3DPEHPK3PXP';

async function withServer(fn) {
  adminAuth._clearForTests();
  const server = app.listen(0);
  try {
    await fn(`http://127.0.0.1:${server.address().port}`);
  } finally {
    delete process.env.ADMIN_TOTP_SECRET;
    adminAuth._clearForTests();
    server.close();
  }
}

test('admin 2FA TOTP : exige mot de passe + code 6 chiffres, bloque le mot de passe seul, anti-rejeu et révocation', async () => {
  await withServer(async (base) => {
    process.env.ADMIN_TOTP_SECRET = TOTP_SECRET;

    const statusRes = await fetch(`${base}/api/admin/auth/status`);
    assert.equal(statusRes.status, 200);
    assert.deepEqual(await statusRes.json(), { configured: true, totpRequired: true });

    // Mot de passe seul sur route protégée : refusé dès que la 2FA est activée
    const directRes = await fetch(`${base}/api/admin/controls`, {
      headers: { Authorization: `Bearer ${process.env.ADMIN_PASSWORD}` },
    });
    assert.equal(directRes.status, 401);

    // Login sans TOTP : refusé
    const noTotp = await fetch(`${base}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: process.env.ADMIN_PASSWORD }),
    });
    assert.equal(noTotp.status, 401);
    assert.equal((await noTotp.json()).totpRequired, true);

    // Login avec TOTP valide : succès + jeton signé adm.
    const code = adminAuth.generateTotp(TOTP_SECRET);
    const okLogin = await fetch(`${base}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: process.env.ADMIN_PASSWORD, totp: code }),
    });
    assert.equal(okLogin.status, 200);
    const { token } = await okLogin.json();
    assert.ok(token.startsWith('adm.'));

    // Rejeu du même code TOTP : refusé
    const replay = await fetch(`${base}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: process.env.ADMIN_PASSWORD, totp: code }),
    });
    assert.equal(replay.status, 401);

    // Accès autorisé avec le jeton de session
    const okControls = await fetch(`${base}/api/admin/controls`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(okControls.status, 200);

    // Déconnexion : révoque immédiatement le jeton
    await fetch(`${base}/api/admin/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    const afterLogout = await fetch(`${base}/api/admin/controls`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(afterLogout.status, 401);
  });
});

test('admin login : verrouillage temporaire (429) après 5 échecs', async () => {
  await withServer(async (base) => {
    for (let i = 0; i < 5; i += 1) {
      const r = await fetch(`${base}/api/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: 'mauvais-mot-de-passe' }),
      });
      assert.equal(r.status, 401);
    }
    const locked = await fetch(`${base}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: process.env.ADMIN_PASSWORD }),
    });
    assert.equal(locked.status, 429);
  });
});

test('anti-SSRF : x-supabase-url ne reçoit jamais serviceRoleKey et ne persiste pas en cache global', () => {
  const prevServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'secret-service-role-test';
  try {
    let insideConfig = null;
    progressStore.runWithRequestContext(
      {
        'x-supabase-url': 'https://attaquant.supabase.co',
        'x-supabase-anon-key': 'anon-key-de-plus-de-vingt-caracteres',
      },
      () => {
        insideConfig = progressStore.getSupabaseConfig();
      },
    );
    assert.equal(insideConfig.url, 'https://attaquant.supabase.co');
    assert.equal(insideConfig.serviceRoleKey, null, 'serviceRoleKey ne doit jamais être attachée à un en-tête client');
    assert.equal(progressStore.getSupabaseConfig(), null, 'aucun cache global ne doit survivre à la requête');
  } finally {
    if (prevServiceKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    else process.env.SUPABASE_SERVICE_ROLE_KEY = prevServiceKey;
  }
});

test('anti-SSRF Web Push : rejette localhost, IP privées, IPv6 et identifiants dans l’URL', async () => {
  const badEndpoints = [
    'http://fcm.googleapis.com/fcm/send/1',
    'https://localhost/push',
    'https://127.0.0.1/push',
    'https://169.254.169.254/latest/meta-data',
    'https://10.0.0.1/push',
    'https://192.168.1.1/push',
    'https://172.16.0.5/push',
    'https://[::1]/push',
    'https://user:pass@fcm.googleapis.com/push',
    'https://fcm.googleapis.com:8443/push',
  ];
  for (const endpoint of badEndpoints) {
    await assert.rejects(
      pushService.saveSubscription('u1', { endpoint, keys: { auth: 'a', p256dh: 'b' } }),
      (err) => err.status === 400,
      `Devait rejeter ${endpoint}`,
    );
  }
});

test('importLegacyState refuse un import massif dépassant les bornes autorisées', () => {
  const manyModules = {};
  for (let i = 0; i < 25; i += 1) manyModules[`mod-${i}`] = ['c1'];
  assert.throws(
    () => progression.importLegacyState({ chaptersRead: manyModules, examBest: {} }, content),
    /trop volumineuse/,
  );
});
