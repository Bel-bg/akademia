const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const progressStore = require('../services/progressService');

const dbPath = path.resolve(__dirname, '../data/db.json');

// Les tests ci-dessous exercent le secours local (sans Supabase configuré) : c'est le seul mode
// testable hors-ligne. En production, SUPABASE_URL est toujours défini et le flux passe par
// /auth/v1/recover puis /auth/v1/verify (type=recovery) côté Supabase.

function withDbSnapshot(fn) {
  return async () => {
    const originalDb = fs.existsSync(dbPath) ? fs.readFileSync(dbPath, 'utf8') : null;
    try {
      await fn();
    } finally {
      if (originalDb !== null) fs.writeFileSync(dbPath, originalDb, 'utf8');
    }
  };
}

// startPasswordReset ne renvoie jamais le code (il est "envoyé par e-mail" ; en secours local, il
// est journalisé sur la sortie standard). On capture temporairement console.log pour le récupérer,
// exactement comme le ferait un développeur qui lit les logs du serveur en local.
async function requestOtpAndCapture(email) {
  const originalLog = console.log;
  let captured = null;
  console.log = (...args) => {
    const line = args.join(' ');
    const match = line.match(/Code de réinitialisation pour .*? : (\d{6})/);
    if (match) captured = match[1];
  };
  try {
    const result = await progressStore.startPasswordReset(email);
    assert.deepEqual(result, { ok: true });
  } finally {
    console.log = originalLog;
  }
  return captured;
}

test(
  'forgot password: happy path resets the password and opens a session',
  withDbSnapshot(async () => {
    const uniqueSuffix = Date.now().toString(36);
    const email = `forgot_${uniqueSuffix}@akademia.test`;
    const username = `user_${uniqueSuffix}`.slice(0, 20);
    const oldPassword = 'ancienMotDePasse1';
    const newPassword = 'nouveauMotDePasse2';

    const signup = await progressStore.signUpUser({ email, password: oldPassword, username, filiere: 'ARI' });
    assert.ok(signup.token);

    const code = await requestOtpAndCapture(email);
    assert.ok(code, 'un code à 6 chiffres doit être journalisé');

    const result = await progressStore.confirmPasswordReset({ email, code, newPassword });
    assert.ok(result.token);
    assert.equal(result.user.id, signup.user.id);
    assert.equal(result.user.username, username);

    // L'ancien mot de passe ne doit plus fonctionner...
    await assert.rejects(progressStore.signInUser({ email, password: oldPassword }));
    // ...et le nouveau doit fonctionner.
    const signinWithNew = await progressStore.signInUser({ email, password: newPassword });
    assert.equal(signinWithNew.user.id, signup.user.id);
  }),
);

test(
  'forgot password: wrong code is rejected and does not change the password',
  withDbSnapshot(async () => {
    const uniqueSuffix = Date.now().toString(36);
    const email = `forgotwrong_${uniqueSuffix}@akademia.test`;
    const username = `user_${uniqueSuffix}`.slice(0, 20);
    const password = 'motDePasseInitial1';

    await progressStore.signUpUser({ email, password, username, filiere: 'ARI' });
    const code = await requestOtpAndCapture(email);
    assert.ok(code);

    const wrongCode = code === '000000' ? '111111' : '000000';
    await assert.rejects(
      progressStore.confirmPasswordReset({ email, code: wrongCode, newPassword: 'autreMotDePasse1' }),
      /Code invalide ou expiré/,
    );

    // Le mot de passe d'origine fonctionne toujours.
    const signin = await progressStore.signInUser({ email, password });
    assert.ok(signin.token);
  }),
);

test(
  'forgot password: code is invalidated after too many wrong attempts',
  withDbSnapshot(async () => {
    const uniqueSuffix = Date.now().toString(36);
    const email = `forgotlock_${uniqueSuffix}@akademia.test`;
    const username = `user_${uniqueSuffix}`.slice(0, 20);
    const password = 'motDePasseInitial1';

    await progressStore.signUpUser({ email, password, username, filiere: 'ARI' });
    const code = await requestOtpAndCapture(email);
    assert.ok(code);
    const wrongCode = code === '000000' ? '111111' : '000000';

    for (let i = 0; i < 5; i += 1) {
      await assert.rejects(
        progressStore.confirmPasswordReset({ email, code: wrongCode, newPassword: 'autreMotDePasse1' }),
      );
    }
    // Même le bon code ne doit plus fonctionner après trop d'essais ratés.
    await assert.rejects(
      progressStore.confirmPasswordReset({ email, code, newPassword: 'autreMotDePasse1' }),
      /Code invalide ou expiré/,
    );
  }),
);

test(
  'forgot password: requesting a code for an unknown email still responds ok (no account enumeration)',
  withDbSnapshot(async () => {
    const result = await progressStore.startPasswordReset('inconnu_xyz@akademia.test');
    assert.deepEqual(result, { ok: true });
  }),
);

test('forgot password: rejects a too-short new password', async () => {
  await assert.rejects(
    progressStore.confirmPasswordReset({ email: 'a@b.co', code: '123456', newPassword: '123' }),
    /au moins 6 caractères/,
  );
});
