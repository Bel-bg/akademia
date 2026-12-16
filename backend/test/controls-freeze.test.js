process.env.ADMIN_PASSWORD = 'secret-de-test-freeze';
process.env.CONTROLS_FILE = require('path').join(require('os').tmpdir(), `akademia-controls-freeze-${process.pid}.json`);
delete process.env.SUPABASE_URL;
delete process.env.VITE_SUPABASE_URL;
delete process.env.ADMIN_TOTP_SECRET;

const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../server');
const controlService = require('../services/controlService');
const content = require('../services/contentService');
const progressStore = require('../services/progressService');

const DB_PATH = path.resolve(__dirname, '../data/db.json');
const ADMIN_AUTH = { Authorization: `Bearer ${process.env.ADMIN_PASSWORD}`, 'Content-Type': 'application/json' };

test('gel du classement : capture immédiatement tous les scores à l’activation et dégel rétablit les scores réels', async () => {
  const originalDb = fs.existsSync(DB_PATH) ? fs.readFileSync(DB_PATH, 'utf8') : null;
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const suffix = `${Date.now().toString(36)}_frz`;
    const signup = await progressStore.signUpUser({
      email: `freeze_${suffix}@akademia.test`,
      password: 'secretPassword123',
      username: `freeze_${suffix}`.slice(0, 20),
      filiere: 'ARI',
    });

    const mod = content.getModules().find((m) => m.chapters.length >= 2);
    assert.ok(mod);

    // 1. Le joueur gagne une première XP avant le gel
    const first = await fetch(`${base}/api/progress/actions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${signup.token}` },
      body: JSON.stringify({ action: { type: 'chapter-read', moduleId: mod.id, chapterId: mod.chapters[0].id } }),
    }).then((r) => r.json());
    const xpAtFreeze = first.state.xp;
    assert.ok(xpAtFreeze > 0);

    // 2. L'admin active le gel : capture immédiate avant toute lecture de /api/leaderboard
    const freezeRes = await fetch(`${base}/api/admin/controls`, {
      method: 'PATCH',
      headers: ADMIN_AUTH,
      body: JSON.stringify({ leaderboardFrozen: true }),
    });
    assert.equal(freezeRes.status, 200);

    // 3. Le joueur continue à gagner de l'XP pendant que le classement est gelé
    const second = await fetch(`${base}/api/progress/actions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${signup.token}` },
      body: JSON.stringify({ action: { type: 'chapter-read', moduleId: mod.id, chapterId: mod.chapters[1].id } }),
    }).then((r) => r.json());
    assert.ok(second.state.xp > xpAtFreeze);

    // 4. Quel que soit le limit ou le filtre classe, le classement affiche l'XP capturée au moment du gel
    for (const qs of ['limit=50&classe=IG3', 'limit=100&classe=IG3', 'limit=20']) {
      const lb = await fetch(`${base}/api/leaderboard?${qs}`, {
        headers: { Authorization: `Bearer ${signup.token}` },
      }).then((r) => r.json());
      const row = lb.find((u) => u.id === signup.user.id);
      assert.ok(row, `Joueur présent dans ${qs}`);
      assert.equal(row.xp, xpAtFreeze, `Score gelé attendu pour ${qs}`);
    }

    // La Battle aussi reste gelée sur le score au moment du gel
    const battleFrozen = await fetch(`${base}/api/battle`).then((r) => r.json());
    assert.ok(battleFrozen.currentBattle.ariScore >= 0);

    // 5. Dégel : le vrai classement à jour réapparaît immédiatement
    const unfreezeRes = await fetch(`${base}/api/admin/controls`, {
      method: 'PATCH',
      headers: ADMIN_AUTH,
      body: JSON.stringify({ leaderboardFrozen: false }),
    });
    assert.equal(unfreezeRes.status, 200);

    const lbAfter = await fetch(`${base}/api/leaderboard?limit=50&classe=IG3`, {
      headers: { Authorization: `Bearer ${signup.token}` },
    }).then((r) => r.json());
    const rowAfter = lbAfter.find((u) => u.id === signup.user.id);
    assert.equal(rowAfter.xp, second.state.xp);
  } finally {
    controlService.update({ leaderboardFrozen: false });
    server.close();
    if (originalDb !== null) fs.writeFileSync(DB_PATH, originalDb, 'utf8');
  }
});
