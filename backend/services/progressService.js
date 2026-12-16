const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { AsyncLocalStorage } = require('node:async_hooks');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../frontend/.env') });

const {
  defaultState,
  levelFromXp,
  normalizeFiliere,
  normalizeAnnee,
  normalizeState,
  themeForFiliere,
  computeBattleScores,
  getBattleWeekBounds,
  badgeTierFromBadges,
} = require('./progressionService');
const cursus = require('./cursus');

// Identité d'un étudiant : filière (programme), année 1-3, spécialité (IG3 uniquement) et thème qui en découle.
// `filiere` désigne ici la spécialité ARI/AIP ; elle vaut null hors IG3.
function identityOf({ programme, annee, filiere } = {}) {
  const p = cursus.normalizeProgramme(programme);
  const a = cursus.normalizeAnnee(annee);
  const spec = cursus.normalizeSpecialite(p, a, filiere);
  return { programme: p, annee: a, filiere: spec, theme: cursus.themeFor(p, a, spec) };
}

function httpError(message, status = 400) {
  const err = new Error(message);
  err.status = status;
  return err;
}

// Vérifie une identité fournie par un client (inscription / changement de profil) ; renvoie l'identité normalisée.
function validateIdentity({ programme, annee, filiere }, fallback = {}) {
  const wantedProgramme = programme ?? fallback.programme;
  if (programme !== undefined && !cursus.PROGRAMMES[String(programme).trim().toUpperCase()]) {
    throw httpError('Filière inconnue.');
  }
  if (annee !== undefined && !cursus.isValidAnnee(annee)) throw httpError('Année invalide (1, 2 ou 3).');
  const id = identityOf({
    programme: wantedProgramme,
    annee: annee ?? fallback.annee,
    filiere: filiere ?? fallback.filiere,
  });
  if (cursus.specialitesFor(id.programme, id.annee).length && !id.filiere) {
    throw httpError('Choisis ta spécialité : ARI ou AIP.');
  }
  return id;
}

const DB_DIR = path.resolve(__dirname, '../data');
const DB_FILE = path.join(DB_DIR, 'db.json');

const requestContext = new AsyncLocalStorage();
let cachedRuntimeSupabaseUrl = null;
let cachedRuntimeSupabaseAnonKey = null;

function isValidSupabaseUrl(url) {
  return (
    typeof url === 'string' &&
    /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url.trim().replace(/\/+$/, '')) &&
    !url.includes('VOTRE-PROJET')
  );
}

function getSupabaseConfig() {
  const envUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '')
    .trim()
    .replace(/\/+$/, '');
  const envAnonKey = (
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    ''
  ).trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim() || null;

  if (isValidSupabaseUrl(envUrl) && envAnonKey) {
    return { url: envUrl, anonKey: envAnonKey, serviceRoleKey };
  }

  const store = requestContext.getStore();
  if (store?.supabaseUrl && store?.supabaseAnonKey) {
    return {
      url: store.supabaseUrl,
      anonKey: store.supabaseAnonKey,
      serviceRoleKey,
    };
  }

  if (cachedRuntimeSupabaseUrl && cachedRuntimeSupabaseAnonKey) {
    return {
      url: cachedRuntimeSupabaseUrl,
      anonKey: cachedRuntimeSupabaseAnonKey,
      serviceRoleKey,
    };
  }

  return null;
}

function runWithRequestContext(headers, fn) {
  const rawUrl = String(headers?.['x-supabase-url'] || '')
    .trim()
    .replace(/\/+$/, '');
  const rawKey = String(headers?.['x-supabase-anon-key'] || '').trim();
  if (isValidSupabaseUrl(rawUrl) && rawKey.length > 20) {
    cachedRuntimeSupabaseUrl = rawUrl;
    cachedRuntimeSupabaseAnonKey = rawKey;
    return requestContext.run({ supabaseUrl: rawUrl, supabaseAnonKey: rawKey }, fn);
  }
  return fn();
}

function isSupabaseConfigured() {
  return Boolean(getSupabaseConfig());
}

function isConfigured() {
  return true;
}

function translateAuthError(msg = '') {
  const m = String(msg).toLowerCase();
  if (m.includes('invalid login') || m.includes('invalid credentials'))
    return 'E-mail ou mot de passe incorrect.';
  if (m.includes('already registered') || m.includes('already been registered') || m.includes('already exists'))
    return 'Cet e-mail est déjà utilisé.';
  if (m.includes('password should be'))
    return 'Le mot de passe doit contenir au moins 6 caractères.';
  if (m.includes('email not confirmed'))
    return 'Confirme ton e-mail (lien reçu par courriel) avant de te connecter.';
  if (m.includes('rate limit') || m.includes('too many requests'))
    return 'Trop de tentatives. Réessaie dans quelques minutes.';
  if (m.includes('otp') || m.includes('token has expired') || m.includes('token is invalid') || m.includes('invalid token'))
    return 'Code invalide ou expiré. Redemande un code.';
  if (m.includes('username') || m.includes('profiles'))
    return 'Ce pseudo est déjà pris. Choisis-en un autre.';
  return msg || 'Opération impossible.';
}

async function readResponse(response) {
  const body = await response.text();
  if (!response.ok) {
    let detail = '';
    try {
      const parsed = JSON.parse(body);
      detail = parsed?.msg || parsed?.error_description || parsed?.message || parsed?.error || '';
    } catch {
      /* ignore */
    }
    const error = new Error(
      detail ? translateAuthError(detail) : `Supabase request failed (${response.status})`,
    );
    error.status = response.status >= 500 ? 502 : response.status;
    error.rawBody = body;
    throw error;
  }
  if (!body.trim()) return null;
  try {
    return JSON.parse(body);
  } catch {
    const error = new Error('Supabase returned an invalid response');
    error.status = 502;
    throw error;
  }
}

async function supabaseRequest(apiPath, accessToken, options = {}) {
  const cfg = getSupabaseConfig();
  if (!cfg) {
    const error = new Error('Supabase backend non configuré');
    error.status = 503;
    throw error;
  }
  const bearer = accessToken || cfg.serviceRoleKey || cfg.anonKey;
  const response = await fetch(`${cfg.url}${apiPath}`, {
    ...options,
    headers: {
      apikey: cfg.anonKey,
      Authorization: `Bearer ${bearer}`,
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
  });
  return readResponse(response);
}

// ==================== STOCKAGE LOCAL DE SECOURS (TESTS / HORS-LIGNE) ====================
function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  if (!stored || typeof stored !== 'string' || !stored.includes(':')) return false;
  const [salt, originalHash] = stored.split(':');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(originalHash, 'hex'));
  } catch {
    return false;
  }
}

function createInitialDb() {
  return {
    users: {},
    sessions: {},
    battleHistory: [],
    battleBaselines: null,
    messages: [],
    actionReceipts: {},
  };
}

let dbCache = null;

function loadDb() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
      const initial = createInitialDb();
      dbCache = {
        users: raw.users || initial.users,
        sessions: raw.sessions || initial.sessions,
        battleHistory: Array.isArray(raw.battleHistory) ? raw.battleHistory : [],
        battleBaselines: raw.battleBaselines && typeof raw.battleBaselines === 'object' ? raw.battleBaselines : null,
        messages: Array.isArray(raw.messages) ? raw.messages : [],
        actionReceipts: raw.actionReceipts || {},
      };
      return dbCache;
    }
  } catch {
    /* fallback to initial DB */
  }
  if (!dbCache) {
    dbCache = createInitialDb();
    saveDb(dbCache);
  }
  return dbCache;
}

function saveDb(db = dbCache) {
  if (!db) return;
  try {
    fs.mkdirSync(DB_DIR, { recursive: true });
    const tmpFile = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf8');
    fs.renameSync(tmpFile, DB_FILE);
  } catch {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
    } catch {
      /* ignore write errors in read-only environments */
    }
  }
}

function sanitizeUser(user) {
  const identity = identityOf({
    programme: user.programme ?? user.state?.programme,
    annee: user.annee ?? user.state?.annee,
    filiere: user.state?.filiere ?? user.filiere,
  });
  return {
    id: user.id,
    email: user.email,
    username: user.username || 'Étudiant',
    ...identity,
  };
}

function findUserByEmail(db, email) {
  const target = String(email || '').trim().toLowerCase();
  return Object.values(db.users).find((u) => u.email.toLowerCase() === target) || null;
}

function findUserByUsername(db, username, excludeUserId = null) {
  const target = String(username || '').trim().toLowerCase();
  return (
    Object.values(db.users).find(
      (u) => u.id !== excludeUserId && u.username.trim().toLowerCase() === target,
    ) || null
  );
}

// ==================== AUTHENTIFICATION & PROFILS ====================
async function isUsernameTakenSupabase(username, excludeUserId = null) {
  try {
    const clean = username.trim();
    const rows = await supabaseRequest(
      `/rest/v1/profiles?select=id,username&username=ilike.${encodeURIComponent(clean)}&limit=10`,
      null,
    );
    if (!Array.isArray(rows)) return false;
    return rows.some(
      (r) =>
        r.id !== excludeUserId &&
        typeof r.username === 'string' &&
        r.username.trim().toLowerCase() === clean.toLowerCase(),
    );
  } catch {
    return false;
  }
}

async function upsertSupabaseProfile(accessToken, { id, username, filiere, programme, annee, xp, level, streak }) {
  const writeToken = getSupabaseConfig()?.serviceRoleKey ? null : accessToken;
  const now = new Date().toISOString();
  const spec = normalizeFiliere(filiere);
  const payload = {
    id,
    username,
    // Jamais de null : la spécialité, une fois choisie, ne se retire pas (déclencheur SQL).
    ...(spec ? { filiere: spec } : {}),
    ...(programme !== undefined ? { programme: cursus.normalizeProgramme(programme) } : {}),
    ...(annee !== undefined ? { annee: normalizeAnnee(annee) } : {}),
    ...(xp !== undefined ? { xp } : {}),
    ...(level !== undefined ? { level } : {}),
    ...(streak !== undefined ? { streak } : {}),
    updated_at: now,
  };
  try {
    await supabaseRequest('/rest/v1/profiles?on_conflict=id', writeToken, {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(payload),
    });
  } catch {
    // Colonne manquante (schéma pas encore migré) : on réessaie sans filière, année ni programme.
    const { filiere: _omit, annee: _omitAnnee, programme: _omitProgramme, ...fallbackPayload } = payload;
    await supabaseRequest('/rest/v1/profiles?on_conflict=id', writeToken, {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(fallbackPayload),
    });
  }
}

async function signUpUser({ email, password, username, filiere, annee, programme }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanUsername = String(username || '').trim();
  const cleanPassword = String(password || '');
  // Anciens clients : sans `programme` on suppose IG ; sans `annee`, 3.
  const identity = validateIdentity({ programme, annee, filiere });
  const normFiliere = identity.filiere;
  const normAnnee = identity.annee;
  const normProgramme = identity.programme;

  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    const err = new Error('Adresse e-mail invalide.');
    err.status = 400;
    throw err;
  }
  if (cleanPassword.length < 6) {
    const err = new Error('Le mot de passe doit contenir au moins 6 caractères.');
    err.status = 400;
    throw err;
  }
  if (!/^[\w.\- À-ÿ]{3,24}$/.test(cleanUsername)) {
    const err = new Error('Pseudo invalide (3 à 24 caractères).');
    err.status = 400;
    throw err;
  }

  const cfg = getSupabaseConfig();
  if (cfg) {
    if (await isUsernameTakenSupabase(cleanUsername)) {
      const err = new Error('Ce pseudo est déjà pris. Choisis-en un autre.');
      err.status = 409;
      throw err;
    }

    let accessToken = null;
    let refreshToken = null;
    let userId = null;

    if (cfg.serviceRoleKey) {
      const createRes = await fetch(`${cfg.url}/auth/v1/admin/users`, {
        method: 'POST',
        headers: {
          apikey: cfg.serviceRoleKey,
          Authorization: `Bearer ${cfg.serviceRoleKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: cleanEmail,
          password: cleanPassword,
          email_confirm: true,
          user_metadata: { username: cleanUsername, filiere: normFiliere, annee: normAnnee, programme: normProgramme },
        }),
      });
      const createdUser = await readResponse(createRes);
      userId = createdUser?.id;

      const tokenRes = await fetch(`${cfg.url}/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: {
          apikey: cfg.anonKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: cleanEmail, password: cleanPassword }),
      });
      const tokenData = await readResponse(tokenRes);
      accessToken = tokenData?.access_token || null;
      refreshToken = tokenData?.refresh_token || null;
      userId = userId || tokenData?.user?.id;
    } else {
      const signUpRes = await fetch(`${cfg.url}/auth/v1/signup`, {
        method: 'POST',
        headers: {
          apikey: cfg.anonKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: cleanEmail,
          password: cleanPassword,
          data: { username: cleanUsername, filiere: normFiliere, annee: normAnnee, programme: normProgramme },
        }),
      });
      const signUpData = await readResponse(signUpRes);
      const u = signUpData?.user || signUpData;
      if (Array.isArray(u?.identities) && u.identities.length === 0) {
        const err = new Error('Cet e-mail est déjà utilisé.');
        err.status = 409;
        throw err;
      }
      userId = u?.id;
      accessToken = signUpData?.access_token || signUpData?.session?.access_token || null;
      refreshToken = signUpData?.refresh_token || signUpData?.session?.refresh_token || null;

      if (!accessToken) {
        try {
          const tokenRes = await fetch(`${cfg.url}/auth/v1/token?grant_type=password`, {
            method: 'POST',
            headers: {
              apikey: cfg.anonKey,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ email: cleanEmail, password: cleanPassword }),
          });
          if (tokenRes.ok) {
            const tokenData = await tokenRes.json();
            accessToken = tokenData?.access_token || null;
            refreshToken = tokenData?.refresh_token || null;
            userId = userId || tokenData?.user?.id;
          }
        } catch {
          /* ignore */
        }
      }
    }

    const initialState = normalizeState({
      ...defaultState(),
      filiere: normFiliere,
      theme: identity.theme,
    });

    if (userId && (accessToken || cfg.serviceRoleKey)) {
      const authBearer = cfg.serviceRoleKey || accessToken;
      try {
        await upsertSupabaseProfile(authBearer, {
          id: userId,
          username: cleanUsername,
          filiere: normFiliere,
          programme: normProgramme,
          annee: normAnnee,
          xp: 0,
          level: 1,
          streak: 0,
        });
      } catch {
        /* profile trigger may have already inserted */
      }
      try {
        await supabaseRequest('/rest/v1/user_state?on_conflict=user_id', authBearer, {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
          body: JSON.stringify({
            user_id: userId,
            state: initialState,
            updated_at: new Date().toISOString(),
          }),
        });
      } catch {
        /* ignore */
      }
    }

    return {
      token: accessToken,
      refreshToken,
      needsConfirmation: !accessToken,
      user: {
        id: userId || crypto.randomUUID(),
        email: cleanEmail,
        username: cleanUsername,
        programme: normProgramme,
        filiere: normFiliere,
        annee: normAnnee,
        theme: identity.theme,
      },
      state: initialState,
    };
  }

  // Fallback local (tests / hors-ligne sans Supabase)
  const db = loadDb();
  if (findUserByEmail(db, cleanEmail)) {
    const err = new Error('Cet e-mail est déjà utilisé.');
    err.status = 409;
    throw err;
  }
  if (findUserByUsername(db, cleanUsername)) {
    const err = new Error('Ce pseudo est déjà pris. Choisis-en un autre.');
    err.status = 409;
    throw err;
  }

  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  const state = normalizeState({
    ...defaultState(),
    filiere: normFiliere,
    theme: identity.theme,
  });

  const user = {
    id,
    email: cleanEmail,
    username: cleanUsername,
    passwordHash: hashPassword(cleanPassword),
    programme: normProgramme,
    filiere: normFiliere,
    annee: normAnnee,
    xp: 0,
    level: 1,
    streak: 0,
    createdAt: now,
    updatedAt: now,
    state,
  };

  const token = crypto.randomBytes(32).toString('hex');
  db.users[id] = user;
  db.sessions[token] = { userId: id, createdAt: now };
  saveDb(db);

  return {
    token,
    refreshToken: token,
    user: sanitizeUser(user),
    state: user.state,
  };
}

async function signInUser({ email, password }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPassword = String(password || '');

  const cfg = getSupabaseConfig();
  if (cfg) {
    const res = await fetch(`${cfg.url}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: {
        apikey: cfg.anonKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email: cleanEmail, password: cleanPassword }),
    });
    if (!res.ok) {
      const bodyText = await res.text();
      let msg = 'E-mail ou mot de passe incorrect.';
      try {
        const parsed = JSON.parse(bodyText);
        const raw = parsed?.error_description || parsed?.msg || parsed?.message || '';
        if (raw) msg = translateAuthError(raw);
      } catch {
        /* ignore */
      }
      const err = new Error(msg);
      err.status = 401;
      throw err;
    }

    const data = await res.json();
    const accessToken = data.access_token;
    const refreshToken = data.refresh_token;
    const authUser = data.user;

    const [profile, loadedState] = await Promise.all([
      getProfile(accessToken, authUser.id).catch(() => null),
      loadProgress(accessToken, authUser.id).catch(() => null),
    ]);

    const identity = identityOf({
      programme: profile?.programme ?? authUser?.user_metadata?.programme,
      annee: profile?.annee ?? authUser?.user_metadata?.annee,
      filiere: loadedState?.filiere ?? profile?.filiere ?? authUser?.user_metadata?.filiere,
    });
    const { filiere, annee } = identity;
    const username =
      profile?.username ||
      authUser?.user_metadata?.username ||
      (authUser?.email ? authUser.email.split('@')[0] : 'Étudiant');

    const state = normalizeState({
      ...(loadedState || defaultState()),
      filiere,
      theme: identity.theme,
    });

    if (!profile) {
      await upsertSupabaseProfile(accessToken, {
        id: authUser.id,
        username,
        filiere,
        programme: identity.programme,
        annee,
        xp: state.xp,
        level: levelFromXp(state.xp),
        streak: state.streak,
      }).catch(() => {});
    }
    if (!loadedState || loadedState.filiere !== filiere) {
      await saveProgress(accessToken, authUser.id, state).catch(() => {});
    }

    return {
      token: accessToken,
      refreshToken,
      user: {
        id: authUser.id,
        email: authUser.email || cleanEmail,
        username,
        programme: identity.programme,
        filiere,
        annee,
        theme: identity.theme,
      },
      state,
    };
  }

  // Fallback local
  const db = loadDb();
  const user = findUserByEmail(db, cleanEmail);
  if (!user || !verifyPassword(cleanPassword, user.passwordHash)) {
    const err = new Error('E-mail ou mot de passe incorrect.');
    err.status = 401;
    throw err;
  }

  user.state = normalizeState(user.state);
  const token = crypto.randomBytes(32).toString('hex');
  db.sessions[token] = { userId: user.id, createdAt: new Date().toISOString() };
  saveDb(db);

  return {
    token,
    refreshToken: token,
    user: sanitizeUser(user),
    state: user.state,
  };
}

async function refreshUserSession(refreshToken) {
  if (!refreshToken || typeof refreshToken !== 'string') {
    const err = new Error('Jeton de rafraîchissement manquant.');
    err.status = 401;
    throw err;
  }

  const cfg = getSupabaseConfig();
  if (cfg) {
    const res = await fetch(`${cfg.url}/auth/v1/token?grant_type=refresh_token`, {
      method: 'POST',
      headers: {
        apikey: cfg.anonKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
    if (!res.ok) {
      const err = new Error('Session expirée, reconnecte-toi.');
      err.status = 401;
      throw err;
    }
    const data = await res.json();
    const accessToken = data.access_token;
    const newRefreshToken = data.refresh_token;
    const authUser = data.user;
    const profile = authUser?.id
      ? await getProfile(accessToken, authUser.id).catch(() => null)
      : null;
    const identity = identityOf({
      programme: profile?.programme ?? authUser?.user_metadata?.programme,
      annee: profile?.annee ?? authUser?.user_metadata?.annee,
      filiere: profile?.filiere ?? authUser?.user_metadata?.filiere,
    });
    const username =
      profile?.username ||
      authUser?.user_metadata?.username ||
      (authUser?.email ? authUser.email.split('@')[0] : 'Étudiant');

    return {
      token: accessToken,
      refreshToken: newRefreshToken,
      user: authUser
        ? {
            id: authUser.id,
            email: authUser.email,
            username,
            ...identity,
          }
        : null,
    };
  }

  const db = loadDb();
  const session = db.sessions[refreshToken];
  const user = session ? db.users[session.userId] : null;
  if (!user) {
    const err = new Error('Session expirée, reconnecte-toi.');
    err.status = 401;
    throw err;
  }
  return {
    token: refreshToken,
    refreshToken,
    user: sanitizeUser(user),
  };
}

async function signOutUser(accessToken) {
  const cfg = getSupabaseConfig();
  if (cfg && accessToken) {
    try {
      await fetch(`${cfg.url}/auth/v1/logout`, {
        method: 'POST',
        headers: {
          apikey: cfg.anonKey,
          Authorization: `Bearer ${accessToken}`,
        },
      });
    } catch {
      /* ignore */
    }
    return;
  }
  const db = loadDb();
  if (accessToken && db.sessions[accessToken]) {
    delete db.sessions[accessToken];
    saveDb(db);
  }
}

// Mot de passe oublié, étape 1/2 : un code à 6 chiffres est envoyé par e-mail (jamais un lien).
// On répond toujours { ok: true }, qu'un compte existe ou non pour cette adresse, afin de ne
// jamais révéler quelles adresses sont inscrites.
const PASSWORD_RESET_OTP_TTL_MS = 10 * 60 * 1000;
const PASSWORD_RESET_OTP_MAX_ATTEMPTS = 5;

async function startPasswordReset(email) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail) {
    const err = new Error('Adresse e-mail requise.');
    err.status = 400;
    throw err;
  }

  const cfg = getSupabaseConfig();
  if (cfg) {
    // Le modèle d'e-mail « Reset Password » du projet Supabase doit inclure {{ .Token }}
    // (le code à 6 chiffres) : c'est ce que /auth/v1/verify (type=recovery) vérifiera ensuite.
    const res = await fetch(`${cfg.url}/auth/v1/recover`, {
      method: 'POST',
      headers: {
        apikey: cfg.anonKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email: cleanEmail }),
    });
    await readResponse(res);
    return { ok: true };
  }

  // Secours local (hors Supabase, dev/tests uniquement) : aucun service d'e-mail n'est câblé ici,
  // la production utilise toujours Supabase. Le code est journalisé côté serveur pour pouvoir tester
  // le parcours complet hors-ligne.
  const db = loadDb();
  const user = findUserByEmail(db, cleanEmail);
  if (user) {
    const code = String(crypto.randomInt(100000, 1000000));
    user.passwordResetOtp = {
      codeHash: hashPassword(code),
      expiresAt: Date.now() + PASSWORD_RESET_OTP_TTL_MS,
      attempts: 0,
    };
    saveDb(db);
    console.log(`[DEV] Code de réinitialisation pour ${cleanEmail} : ${code} (expire dans 10 min)`);
  }
  return { ok: true };
}

// Mot de passe oublié, étape 2/2 : vérifie le code reçu par e-mail et applique le nouveau mot de
// passe. En cas de succès, une session est ouverte directement (même forme de réponse que signin).
async function confirmPasswordReset({ email, code, newPassword }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanCode = String(code || '').trim();
  const cleanPassword = String(newPassword || '');

  if (!cleanEmail || !cleanCode) {
    const err = new Error('Adresse e-mail et code requis.');
    err.status = 400;
    throw err;
  }
  if (cleanPassword.length < 6) {
    const err = new Error('Le mot de passe doit contenir au moins 6 caractères.');
    err.status = 400;
    throw err;
  }

  const invalidCodeError = () => {
    const err = new Error('Code invalide ou expiré. Redemande un code.');
    err.status = 400;
    return err;
  };

  const cfg = getSupabaseConfig();
  if (cfg) {
    const verifyRes = await fetch(`${cfg.url}/auth/v1/verify`, {
      method: 'POST',
      headers: {
        apikey: cfg.anonKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ type: 'recovery', email: cleanEmail, token: cleanCode }),
    });
    let verified;
    try {
      verified = await readResponse(verifyRes);
    } catch {
      throw invalidCodeError();
    }
    const accessToken = verified?.access_token;
    const authUser = verified?.user;
    if (!accessToken || !authUser) throw invalidCodeError();

    const updateRes = await fetch(`${cfg.url}/auth/v1/user`, {
      method: 'PUT',
      headers: {
        apikey: cfg.anonKey,
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ password: cleanPassword }),
    });
    await readResponse(updateRes);

    const [profile, loadedState] = await Promise.all([
      getProfile(accessToken, authUser.id).catch(() => null),
      loadProgress(accessToken, authUser.id).catch(() => null),
    ]);
    const identity = identityOf({
      programme: profile?.programme ?? authUser?.user_metadata?.programme,
      annee: profile?.annee ?? authUser?.user_metadata?.annee,
      filiere: loadedState?.filiere ?? profile?.filiere ?? authUser?.user_metadata?.filiere,
    });
    const username =
      profile?.username ||
      authUser?.user_metadata?.username ||
      (authUser?.email ? authUser.email.split('@')[0] : 'Étudiant');
    const state = normalizeState({
      ...(loadedState || defaultState()),
      filiere: identity.filiere,
      theme: identity.theme,
    });

    return {
      token: accessToken,
      refreshToken: verified.refresh_token,
      user: {
        id: authUser.id,
        email: authUser.email || cleanEmail,
        username,
        programme: identity.programme,
        filiere: identity.filiere,
        annee: identity.annee,
        theme: identity.theme,
      },
      state,
    };
  }

  // Secours local (hors Supabase, dev/tests uniquement)
  const db = loadDb();
  const user = findUserByEmail(db, cleanEmail);
  const otp = user?.passwordResetOtp;
  if (!user || !otp) throw invalidCodeError();
  if (Date.now() > otp.expiresAt) {
    delete user.passwordResetOtp;
    saveDb(db);
    throw invalidCodeError();
  }
  if (otp.attempts >= PASSWORD_RESET_OTP_MAX_ATTEMPTS) {
    delete user.passwordResetOtp;
    saveDb(db);
    throw invalidCodeError();
  }
  if (!verifyPassword(cleanCode, otp.codeHash)) {
    otp.attempts += 1;
    saveDb(db);
    throw invalidCodeError();
  }

  user.passwordHash = hashPassword(cleanPassword);
  user.updatedAt = new Date().toISOString();
  delete user.passwordResetOtp;
  user.state = normalizeState(user.state);
  const token = crypto.randomBytes(32).toString('hex');
  db.sessions[token] = { userId: user.id, createdAt: new Date().toISOString() };
  saveDb(db);

  return {
    token,
    refreshToken: token,
    user: sanitizeUser(user),
    state: user.state,
  };
}

async function verifyAccessToken(accessToken) {
  if (!accessToken) return null;
  const cfg = getSupabaseConfig();
  if (cfg) {
    try {
      const response = await fetch(`${cfg.url}/auth/v1/user`, {
        headers: { apikey: cfg.anonKey, Authorization: `Bearer ${accessToken}` },
      });
      if (!response.ok) return null;
      const user = await response.json();
      if (!user?.id) return null;
      const identity = identityOf(user.user_metadata || {});
      return {
        id: user.id,
        email: user.email,
        username:
          user.user_metadata?.username ||
          (user.email ? user.email.split('@')[0] : 'Étudiant'),
        ...identity,
        user_metadata: user.user_metadata,
        // Dossier de modération (avertissements) : lu tel que Supabase le renvoie, jamais exposé tel quel par l'API.
        moderation: user.app_metadata?.moderation || null,
      };
    } catch {
      return null;
    }
  }

  const db = loadDb();
  const session = db.sessions[accessToken];
  if (!session) return null;
  const user = db.users[session.userId];
  if (!user) return null;
  return sanitizeUser(user);
}

// ==================== PROGRESSION & PROFIL ====================
async function getProfile(accessToken, userId) {
  if (isSupabaseConfigured()) {
    try {
      let rows;
      try {
        rows = await supabaseRequest(
          `/rest/v1/profiles?select=id,username,filiere,programme,annee,xp,level,streak,created_at&id=eq.${encodeURIComponent(userId)}&limit=1`,
          accessToken,
        );
      } catch {
        // Colonnes `annee`/`programme` pas encore migrées : on lit sans elles (IG, année 3 par défaut).
        rows = await supabaseRequest(
          `/rest/v1/profiles?select=id,username,filiere,xp,level,streak,created_at&id=eq.${encodeURIComponent(userId)}&limit=1`,
          accessToken,
        );
      }
      const row = rows?.[0];
      if (!row) return null;
      const identity = identityOf(row);
      return {
        id: row.id,
        username: row.username,
        ...identity,
        storedFiliere: normalizeFiliere(row.filiere),
        xp: row.xp ?? 0,
        level: row.level ?? levelFromXp(row.xp ?? 0),
        streak: row.streak ?? 0,
        created_at: row.created_at,
      };
    } catch {
      const rows = await supabaseRequest(
        `/rest/v1/profiles?select=id,username,xp,level,streak,created_at&id=eq.${encodeURIComponent(userId)}&limit=1`,
        accessToken,
      );
      const row = rows?.[0];
      if (!row) return null;
      return {
        id: row.id,
        username: row.username,
        ...identityOf({}),
        xp: row.xp ?? 0,
        level: row.level ?? levelFromXp(row.xp ?? 0),
        streak: row.streak ?? 0,
        created_at: row.created_at,
      };
    }
  }

  const db = loadDb();
  const user = db.users[userId];
  if (!user) return null;
  return sanitizeUser(user);
}

async function loadProgress(accessToken, userId) {
  if (isSupabaseConfigured()) {
    const [rows, profile] = await Promise.all([
      supabaseRequest(
        `/rest/v1/user_state?select=state&user_id=eq.${encodeURIComponent(userId)}&limit=1`,
        accessToken,
      ),
      getProfile(accessToken, userId).catch(() => null),
    ]);
    const rawState = rows?.[0]?.state ?? null;
    if (!rawState) return null;
    const normalized = normalizeState(rawState);
    const identity = identityOf({
      programme: profile?.programme,
      annee: profile?.annee,
      filiere: normalized.filiere ?? profile?.filiere,
    });
    normalized.filiere = identity.filiere;
    normalized.theme = identity.theme;
    return normalized;
  }

  const db = loadDb();
  const user = db.users[userId];
  if (!user) return null;
  user.state = normalizeState(user.state);
  return user.state;
}

async function saveProgress(accessToken, userId, state) {
  if (isSupabaseConfigured()) {
    const writeToken = getSupabaseConfig()?.serviceRoleKey ? null : accessToken;
    const profile = await getProfile(accessToken, userId).catch(() => null);
    const identity = identityOf({
      programme: profile?.programme,
      annee: profile?.annee,
      filiere: profile?.filiere ?? state?.filiere,
    });
    const normalized = normalizeState(state);
    normalized.filiere = identity.filiere;
    normalized.theme = identity.theme;
    const now = new Date().toISOString();

    await supabaseRequest('/rest/v1/user_state?on_conflict=user_id', writeToken, {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({
        user_id: userId,
        state: normalized,
        updated_at: now,
      }),
    });

    if (profile) {
      const patchBody = {
        xp: normalized.xp,
        level: levelFromXp(normalized.xp),
        streak: normalized.streak,
        // Dénormalisé depuis le state privé pour être visible par tout le monde (classement, messages…) :
        // voir CustomAvatar côté front. `character_id`/`badge_tier` peuvent ne pas encore exister en base
        // (migration non appliquée) : on retombe alors sur le patch sans ces deux champs.
        character_id: normalized.characterId ?? null,
        badge_tier: badgeTierFromBadges(normalized.badges),
        ...(!profile.filiere && normalized.filiere ? { filiere: normalized.filiere } : {}),
        updated_at: now,
      };
      try {
        await supabaseRequest(`/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}`, writeToken, {
          method: 'PATCH',
          headers: { Prefer: 'return=minimal' },
          body: JSON.stringify(patchBody),
        });
      } catch {
        const { character_id: _omitChar, badge_tier: _omitTier, ...withoutCosmetics } = patchBody;
        try {
          await supabaseRequest(`/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}`, writeToken, {
            method: 'PATCH',
            headers: { Prefer: 'return=minimal' },
            body: JSON.stringify(withoutCosmetics),
          });
        } catch {
          const { filiere: _omit, ...fallbackPatch } = withoutCosmetics;
          await supabaseRequest(`/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}`, writeToken, {
            method: 'PATCH',
            headers: { Prefer: 'return=minimal' },
            body: JSON.stringify(fallbackPatch),
          });
        }
      }
    } else {
      const authUser = await verifyAccessToken(accessToken);
      const fallbackUsername =
        authUser?.username || `etudiant_${String(userId).replace(/-/g, '').slice(0, 6)}`;
      await upsertSupabaseProfile(writeToken, {
        id: userId,
        username: fallbackUsername,
        filiere: normalized.filiere || authUser?.filiere || undefined,
        programme: authUser?.programme,
        annee: authUser?.annee,
        xp: normalized.xp,
        level: levelFromXp(normalized.xp),
        streak: normalized.streak,
      }).catch(() => {});
    }

    return normalized;
  }

  const db = loadDb();
  const user = db.users[userId];
  if (!user) {
    const err = new Error('Utilisateur introuvable');
    err.status = 404;
    throw err;
  }
  const identity = identityOf({
    programme: user.programme,
    annee: user.annee,
    filiere: user.filiere || user.state?.filiere,
  });
  const normalized = normalizeState(state);
  normalized.filiere = identity.filiere;
  normalized.theme = identity.theme;
  user.state = normalized;
  user.filiere = normalized.filiere ?? user.filiere;
  user.xp = normalized.xp;
  user.level = levelFromXp(normalized.xp);
  user.streak = normalized.streak;
  user.characterId = normalized.characterId ?? null;
  user.badgeTier = badgeTierFromBadges(normalized.badges);
  user.updatedAt = new Date().toISOString();
  saveDb(db);
  return normalized;
}

function assertUsernameFormat(clean) {
  if (!/^[\w.\- ·À-ÿ]{3,28}$/.test(clean)) throw httpError('Pseudo invalide (3 à 24 caractères).');
}

// Résout l'identité demandée par un patch de profil. `current.filiere` doit être la spécialité STOCKÉE (même hors IG3) :
// elle ne peut plus changer une fois choisie (déclencheur SQL), mais n'est utilisée que dans la classe IG3.
function resolvePatchIdentity(patch, current) {
  const touches = patch.programme !== undefined || patch.annee !== undefined || patch.filiere !== undefined;
  const stored = normalizeFiliere(current.filiere);
  if (patch.filiere !== undefined) {
    const wanted = normalizeFiliere(patch.filiere);
    if (!wanted) throw httpError('Spécialité invalide (ARI ou AIP attendu).');
    if (stored && stored !== wanted) throw httpError('La spécialité ne peut plus être modifiée une fois choisie.');
  }
  return touches ? validateIdentity(patch, current) : identityOf(current);
}

async function updateProfile(accessToken, userId, { username, filiere, annee, programme }) {
  const patch = { programme, annee, filiere };
  if (isSupabaseConfigured()) {
    const [profile, currentState, authUser] = await Promise.all([
      getProfile(accessToken, userId).catch(() => null),
      loadProgress(accessToken, userId).catch(() => null),
      verifyAccessToken(accessToken).catch(() => null),
    ]);

    let finalUsername = profile?.username || authUser?.username || 'Étudiant';
    if (typeof username === 'string' && username.trim()) {
      const clean = username.trim();
      assertUsernameFormat(clean);
      if (await isUsernameTakenSupabase(clean, userId)) throw httpError('Ce pseudo est déjà pris.', 409);
      finalUsername = clean;
    }

    const identity = resolvePatchIdentity(patch, {
      programme: profile?.programme ?? authUser?.programme,
      annee: profile?.annee ?? authUser?.annee,
      filiere: profile?.storedFiliere ?? profile?.filiere ?? currentState?.filiere ?? authUser?.filiere,
    });
    const nextState = normalizeState({
      ...(currentState || defaultState()),
      filiere: identity.filiere,
      theme: identity.theme,
    });

    await upsertSupabaseProfile(accessToken, {
      id: userId,
      username: finalUsername,
      filiere: identity.filiere,
      programme: identity.programme,
      annee: identity.annee,
      xp: nextState.xp,
      level: levelFromXp(nextState.xp),
      streak: nextState.streak,
    });

    await saveProgress(accessToken, userId, nextState);

    const cfg = getSupabaseConfig();
    if (cfg && accessToken) {
      await fetch(`${cfg.url}/auth/v1/user`, {
        method: 'PUT',
        headers: {
          apikey: cfg.anonKey,
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          data: { username: finalUsername, filiere: identity.filiere, annee: identity.annee, programme: identity.programme },
        }),
      }).catch(() => {});
    }

    return {
      user: { id: userId, email: authUser?.email, username: finalUsername, ...identity },
      state: nextState,
    };
  }

  const db = loadDb();
  const user = db.users[userId];
  if (!user) throw httpError('Utilisateur introuvable', 404);

  if (typeof username === 'string' && username.trim()) {
    const clean = username.trim();
    assertUsernameFormat(clean);
    if (findUserByUsername(db, clean, userId)) throw httpError('Ce pseudo est déjà pris.', 409);
    user.username = clean;
  }

  const identity = resolvePatchIdentity(patch, {
    programme: user.programme,
    annee: user.annee,
    filiere: user.filiere || user.state?.filiere,
  });
  user.programme = identity.programme;
  user.annee = identity.annee;
  if (identity.filiere) user.filiere = identity.filiere;
  user.state = normalizeState({ ...user.state, filiere: identity.filiere, theme: identity.theme });

  user.updatedAt = new Date().toISOString();
  saveDb(db);
  return {
    user: sanitizeUser(user),
    state: user.state,
  };
}

// ==================== CLASSEMENT & BATTLES ====================
// Une « classe » = filière + année, ex. « GRH2 » ou « IG3 ». Ancien format : année seule = classe IG de cette année.
function parseClasse(classe, anneeLegacy) {
  const m = /^([A-Za-z]+)([123])$/.exec(String(classe ?? '').trim());
  if (m && cursus.PROGRAMMES[m[1].toUpperCase()]) return { programme: m[1].toUpperCase(), annee: Number(m[2]) };
  if (cursus.isValidAnnee(anneeLegacy)) return { programme: cursus.DEFAULT_PROGRAMME, annee: Number(anneeLegacy) };
  return null;
}

async function getLeaderboard(accessToken, limit = 50, filter = {}) {
  const safeLimit = Math.min(1000, Math.max(1, Number.parseInt(limit, 10) || 50));
  const wanted = parseClasse(filter?.classe, filter?.annee);
  const toRow = (r) => {
    const identity = identityOf(r);
    const xp = r.xp ?? 0;
    return {
      id: r.id,
      username: r.username,
      programme: identity.programme,
      filiere: identity.filiere,
      annee: identity.annee,
      xp,
      level: r.level ?? levelFromXp(xp),
      streak: r.streak ?? 0,
      // Personnage et palier de badges équipés : visibles par tout le monde (voir CustomAvatar côté front).
      // Peuvent être absents si `character_id`/`badge_tier` ne sont pas encore migrés en base.
      characterId: r.character_id ?? null,
      badgeTier: r.badge_tier ?? 0,
    };
  };

  if (isSupabaseConfigured()) {
    const order = 'order=xp.desc,streak.desc,id.asc';
    let rows;
    try {
      const where = wanted ? `&programme=eq.${wanted.programme}&annee=eq.${wanted.annee}` : '';
      rows = await supabaseRequest(
        `/rest/v1/profiles?select=id,username,filiere,programme,annee,xp,level,streak,character_id,badge_tier${where}&${order}&limit=${safeLimit}`,
        accessToken,
      );
    } catch {
      try {
        // Colonnes `character_id`/`badge_tier` pas encore migrées : classement sans les cosmétiques.
        const where = wanted ? `&programme=eq.${wanted.programme}&annee=eq.${wanted.annee}` : '';
        rows = await supabaseRequest(
          `/rest/v1/profiles?select=id,username,filiere,programme,annee,xp,level,streak${where}&${order}&limit=${safeLimit}`,
          accessToken,
        );
      } catch {
        // Colonne `programme` pas encore migrée : tout le monde est en IG. Une autre filière renvoie donc une liste vide.
        if (wanted && wanted.programme !== cursus.DEFAULT_PROGRAMME) return [];
        try {
          const where = wanted ? `&annee=eq.${wanted.annee}` : '';
          rows = await supabaseRequest(
            `/rest/v1/profiles?select=id,username,filiere,annee,xp,level,streak${where}&${order}&limit=${safeLimit}`,
            accessToken,
          );
        } catch {
          // Colonne `annee` absente aussi : tout le monde est en IG3.
          if (wanted && wanted.annee !== 3) return [];
          try {
            rows = await supabaseRequest(
              `/rest/v1/profiles?select=id,username,filiere,xp,level,streak&${order}&limit=${safeLimit}`,
              accessToken,
            );
          } catch {
            rows = await supabaseRequest(
              `/rest/v1/profiles?select=id,username,xp,level,streak&${order}&limit=${safeLimit}`,
              accessToken,
            );
          }
        }
      }
    }
    return (rows || []).map(toRow);
  }

  const db = loadDb();
  return Object.values(db.users)
    .map((u) =>
      toRow({
        id: u.id,
        username: u.username,
        programme: u.programme,
        annee: u.annee,
        filiere: u.state?.filiere ?? u.filiere,
        xp: u.state?.xp ?? u.xp ?? 0,
        streak: u.state?.streak ?? u.streak ?? 0,
        character_id: u.characterId ?? null,
        badge_tier: u.badgeTier ?? 0,
      }),
    )
    .filter((u) => !wanted || (u.programme === wanted.programme && u.annee === wanted.annee))
    .sort((a, b) => b.xp - a.xp)
    .slice(0, safeLimit);
}

// La Battle ARI contre AIP ne concerne que la classe IG3 : le paramètre est conservé pour compatibilité, mais ignoré.
async function getBattleData(referenceDate = new Date(), _anneeInput = 3) {
  const annee = 3;
  if (isSupabaseConfigured()) {
    try {
      let profiles = [];
      try {
        profiles =
          (await supabaseRequest('/rest/v1/profiles?select=id,filiere,programme,annee,xp&limit=5000', null)) || [];
      } catch {
        // Colonnes `programme`/`annee` pas encore migrées : tout le monde est en IG, 3ᵉ année.
        try {
          profiles =
            (await supabaseRequest('/rest/v1/profiles?select=id,filiere,xp&limit=5000', null)) || [];
        } catch {
          profiles = [];
        }
      }
      const usersMap = {};
      for (const p of profiles) {
        usersMap[p.id] = {
          filiere: normalizeFiliere(p.filiere),
          programme: cursus.normalizeProgramme(p.programme),
          annee: normalizeAnnee(p.annee),
          xp: p.xp ?? 0,
        };
      }
      // Même logique que pour le stockage local : l'XP de la Battle repart de zéro chaque semaine, sans
      // jamais toucher à l'XP de profil. Si la table `battle_baselines` n'existe pas encore côté Supabase,
      // on retombe silencieusement sur l'ancien comportement (score = XP totale) plutôt que de faire
      // planter la Battle — voir le message renvoyé à l'utilisateur pour la migration SQL à appliquer.
      const bounds = getBattleWeekBounds(referenceDate);
      let baselines = {};
      try {
        const rows =
          (await supabaseRequest(`/rest/v1/battle_baselines?select=user_id,xp&week_id=eq.${bounds.id}`, null)) || [];
        baselines = Object.fromEntries(rows.map((r) => [r.user_id, Number(r.xp) || 0]));
        const missing = Object.keys(usersMap).filter((id) => baselines[id] === undefined);
        if (missing.length) {
          const toInsert = missing.map((id) => ({ user_id: id, week_id: bounds.id, xp: usersMap[id].xp }));
          try {
            await supabaseRequest('/rest/v1/battle_baselines', null, {
              method: 'POST',
              headers: { Prefer: 'resolution=ignore-duplicates' },
              body: JSON.stringify(toInsert),
            });
          } catch {
            /* best effort : au pire, un utilisateur voit son XP de la semaine recalculé au prochain appel */
          }
          for (const id of missing) baselines[id] = usersMap[id].xp;
        }
      } catch {
        baselines = {}; // table absente : chaque xp sera traitée comme sa propre baseline (delta = 0), voir computeBattleScores
      }
      const currentBattle = computeBattleScores(usersMap, referenceDate, annee, baselines);

      let history = [];
      try {
        let battleRows;
        try {
          battleRows =
            (await supabaseRequest(
              `/rest/v1/battles?select=*&status=eq.completed&annee=eq.${annee}&order=ends_at.desc&limit=20`,
              null,
            )) || [];
        } catch {
          // Colonne `annee` absente de `battles` : l'historique existant est celui de la 3ᵉ année.
          battleRows =
            annee === 3
              ? (await supabaseRequest(
                  '/rest/v1/battles?select=*&status=eq.completed&order=ends_at.desc&limit=20',
                  null,
                )) || []
              : [];
        }
        history = battleRows.map((b) => ({
          id: b.id,
          weekLabel: b.week_label || b.weekLabel,
          startsAt: b.starts_at || b.startsAt,
          endsAt: b.ends_at || b.endsAt,
          ariScore: b.ari_score ?? b.ariScore ?? 0,
          aipScore: b.aip_score ?? b.aipScore ?? 0,
          ariMembers: b.ari_members ?? b.ariMembers ?? 0,
          aipMembers: b.aip_members ?? b.aipMembers ?? 0,
          winner: b.winner || 'EGALITE',
          status: 'completed',
        }));
      } catch {
        history = [];
      }

      if (currentBattle.isFinished && !history.some((h) => h.id === currentBattle.id)) {
        history.unshift({
          id: currentBattle.id,
          weekLabel: currentBattle.weekLabel,
          startsAt: currentBattle.startsAt,
          endsAt: currentBattle.endsAt,
          ariScore: currentBattle.ariScore,
          aipScore: currentBattle.aipScore,
          ariMembers: currentBattle.ariMembers,
          aipMembers: currentBattle.aipMembers,
          winner: currentBattle.winner,
          status: 'completed',
        });
      }

      return { currentBattle, history };
    } catch {
      /* fallback to local battle computation */
    }
  }

  const db = loadDb();
  if (!Array.isArray(db.battleHistory)) {
    db.battleHistory = [];
  }
  const bounds = getBattleWeekBounds(referenceDate);
  // L'XP de la Battle repart de zéro chaque semaine : on fige l'XP de chaque utilisateur au début de la
  // semaine (`battleBaselines`), sans jamais toucher à son XP de profil. Un nouvel utilisateur (ou un
  // utilisateur jamais vu depuis le début de cette semaine) obtient pour baseline son XP courant, pour
  // que son compteur de Battle démarre bien à zéro et non avec tout son historique.
  if (!db.battleBaselines || db.battleBaselines.weekId !== bounds.id) {
    db.battleBaselines = { weekId: bounds.id, xp: {} };
  }
  let baselinesDirty = false;
  for (const [id, u] of Object.entries(db.users || {})) {
    if (db.battleBaselines.xp[id] === undefined) {
      db.battleBaselines.xp[id] = Number(u.state?.xp ?? u.xp) || 0;
      baselinesDirty = true;
    }
  }
  if (baselinesDirty) saveDb(db);
  const currentBattle = computeBattleScores(db.users, referenceDate, annee, db.battleBaselines.xp);

  if (currentBattle.isFinished) {
    const existingIdx = db.battleHistory.findIndex((b) => b.id === currentBattle.id);
    const historyItem = {
      id: currentBattle.id,
      weekLabel: currentBattle.weekLabel,
      startsAt: currentBattle.startsAt,
      endsAt: currentBattle.endsAt,
      ariScore: currentBattle.ariScore,
      aipScore: currentBattle.aipScore,
      ariMembers: currentBattle.ariMembers,
      aipMembers: currentBattle.aipMembers,
      winner: currentBattle.winner,
      annee,
      status: 'completed',
    };
    if (existingIdx >= 0) {
      db.battleHistory[existingIdx] = historyItem;
    } else {
      db.battleHistory.unshift(historyItem);
      saveDb(db);
    }
  }

  return {
    currentBattle,
    history: db.battleHistory.filter((b) => normalizeAnnee(b.annee) === annee),
  };
}

async function getFeed(_userId) {
  return getBattleData();
}

async function togglePostLike(_userId, postId) {
  return { id: postId, likes: 0, liked: false };
}

async function addPostComment(_userId, _postId, _text) {
  return { id: `c-${crypto.randomUUID()}`, author: '', filiere: 'ARI', text: '', at: 'À l’instant' };
}

async function voteBattle(_userId, _campInput) {
  const battle = await getBattleData();
  return {
    AIP: battle.currentBattle.aipScore,
    ARI: battle.currentBattle.ariScore,
    userVote: null,
  };
}

// ==================== MESSAGERIE & REÇUS D'ACTIONS ====================
async function insertMessage(accessToken, senderId, recipientId, body) {
  if (isSupabaseConfigured()) {
    const rows = await supabaseRequest('/rest/v1/messages', accessToken, {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ sender_id: senderId, recipient_id: recipientId, body }),
    });
    return rows?.[0] ?? null;
  }

  const db = loadDb();
  if (!Array.isArray(db.messages)) db.messages = [];
  const msg = {
    id: crypto.randomUUID(),
    sender_id: senderId,
    recipient_id: recipientId,
    body,
    created_at: new Date().toISOString(),
  };
  db.messages.push(msg);
  saveDb(db);
  return msg;
}

async function deleteMessageForParticipants(accessToken, userId, messageId) {
  if (isSupabaseConfigured()) {
    const query = new URLSearchParams({
      select: 'id',
      id: `eq.${messageId}`,
      or: `(sender_id.eq.${userId},recipient_id.eq.${userId})`,
    });
    const rows = await supabaseRequest(`/rest/v1/messages?${query}`, accessToken, {
      method: 'DELETE',
      headers: { Prefer: 'return=representation' },
    });
    return rows?.length ?? 0;
  }

  const db = loadDb();
  if (!Array.isArray(db.messages)) return 0;
  const initialLen = db.messages.length;
  db.messages = db.messages.filter(
    (m) => !(m.id === messageId && (m.sender_id === userId || m.recipient_id === userId)),
  );
  saveDb(db);
  return initialLen - db.messages.length;
}

async function deleteConversationForParticipants(accessToken, userId, partnerId) {
  if (isSupabaseConfigured()) {
    const conversation = `(and(sender_id.eq.${userId},recipient_id.eq.${partnerId}),and(sender_id.eq.${partnerId},recipient_id.eq.${userId}))`;
    const query = new URLSearchParams({ select: 'id', or: conversation });
    const rows = await supabaseRequest(`/rest/v1/messages?${query}`, accessToken, {
      method: 'DELETE',
      headers: { Prefer: 'return=representation' },
    });
    return rows?.length ?? 0;
  }

  const db = loadDb();
  if (!Array.isArray(db.messages)) return 0;
  const initialLen = db.messages.length;
  db.messages = db.messages.filter(
    (m) =>
      !(
        (m.sender_id === userId && m.recipient_id === partnerId) ||
        (m.sender_id === partnerId && m.recipient_id === userId)
      ),
  );
  saveDb(db);
  return initialLen - db.messages.length;
}

const memoryReceipts = new Map();

async function getActionReceipt(accessToken, userId, actionId) {
  if (!actionId) return null;
  if (isSupabaseConfigured()) {
    try {
      const query = new URLSearchParams({
        select: 'result',
        user_id: `eq.${userId}`,
        action_id: `eq.${actionId}`,
        limit: '1',
      });
      const rows = await supabaseRequest(`/rest/v1/progress_action_receipts?${query}`, accessToken);
      if (rows?.[0]?.result) return rows[0].result;
    } catch {
      /* fallback to memoryReceipts if table does not exist */
    }
    return memoryReceipts.get(`${userId}:${actionId}`) ?? null;
  }

  const db = loadDb();
  return db.actionReceipts?.[`${userId}:${actionId}`] ?? null;
}

async function saveActionReceipt(accessToken, userId, actionId, result) {
  if (!actionId) return;
  if (isSupabaseConfigured()) {
    memoryReceipts.set(`${userId}:${actionId}`, result);
    try {
      await supabaseRequest('/rest/v1/progress_action_receipts', accessToken, {
        method: 'POST',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({ user_id: userId, action_id: actionId, result }),
      });
    } catch {
      /* ignore if progress_action_receipts table is missing */
    }
    return;
  }

  const db = loadDb();
  if (!db.actionReceipts) db.actionReceipts = {};
  db.actionReceipts[`${userId}:${actionId}`] = result;
  saveDb(db);
}

function overtakenPlayerIds(before, after, userId) {
  if (!Array.isArray(before) || !Array.isArray(after)) return [];
  const oldRank = before.findIndex((player) => player.id === userId);
  const newRank = after.findIndex((player) => player.id === userId);
  if (oldRank < 0 || newRank < 0 || newRank >= oldRank) return [];
  return before.slice(newRank, oldRank).map((player) => player.id);
}

// Liste complète des étudiants pour l'administration (nécessite SUPABASE_SERVICE_ROLE_KEY).
// Retourne null si Supabase n'est pas utilisable : l'appelant retombe alors sur le stockage local.
async function listUsersForAdmin() {
  const cfg = getSupabaseConfig();
  if (!cfg || !cfg.serviceRoleKey) return null;
  try {
    const [profiles, states, authList] = await Promise.all([
      supabaseRequest('/rest/v1/profiles?select=*&limit=5000', null),
      supabaseRequest('/rest/v1/user_state?select=user_id,state,updated_at&limit=5000', null),
      supabaseRequest('/auth/v1/admin/users?per_page=1000', null).catch(() => null),
    ]);
    const stateById = new Map((states || []).map((r) => [r.user_id, r]));
    const authById = new Map(((authList && authList.users) || []).map((u) => [u.id, u]));
    return (profiles || []).map((p) => {
      const st = stateById.get(p.id);
      return {
        id: p.id,
        email: authById.get(p.id)?.email || null,
        bannedUntil: authById.get(p.id)?.banned_until || null,
        moderation: authById.get(p.id)?.app_metadata?.moderation || null,
        username: p.username,
        filiere: p.filiere,
        programme: p.programme ?? cursus.DEFAULT_PROGRAMME,
        annee: p.annee ?? 3,
        xp: p.xp,
        level: p.level,
        streak: p.streak,
        createdAt: p.created_at,
        updatedAt: st?.updated_at || p.updated_at,
        state: st?.state ? normalizeState(st.state) : {},
      };
    });
  } catch (err) {
    console.warn('[admin] lecture Supabase impossible :', err.message);
    return null;
  }
}

// Suspension d'un compte via l'API d'administration Supabase (ban_duration). hours = 0 → réactivation.
async function setUserBan(userId, hours, moderation) {
  const cfg = getSupabaseConfig();
  if (!cfg || !cfg.serviceRoleKey) {
    const error = new Error('Suspension indisponible : clé de service Supabase non configurée.');
    error.status = 503;
    throw error;
  }
  return supabaseRequest(`/auth/v1/admin/users/${encodeURIComponent(userId)}`, null, {
    method: 'PUT',
    body: JSON.stringify({
      ban_duration: hours > 0 ? `${Math.round(hours)}h` : 'none',
      // app_metadata n'est modifiable que par le serveur : l'élève ne peut ni modifier ni effacer son dossier de modération.
      ...(moderation ? { app_metadata: { moderation } } : {}),
    }),
  });
}

// Dossier de modération (avertissements, motifs) : stocké dans app_metadata, jamais modifiable par l'élève.
async function setUserModeration(userId, moderation) {
  const cfg = getSupabaseConfig();
  if (!cfg || !cfg.serviceRoleKey) {
    const error = new Error('Modération indisponible : clé de service Supabase non configurée.');
    error.status = 503;
    throw error;
  }
  return supabaseRequest(`/auth/v1/admin/users/${encodeURIComponent(userId)}`, null, {
    method: 'PUT',
    body: JSON.stringify({ app_metadata: { moderation } }),
  });
}

// E-mail de réinitialisation de mot de passe envoyé par Supabase (l'administrateur ne voit ni ne choisit jamais de mot de passe).
async function requestPasswordReset(email) {
  return supabaseRequest('/auth/v1/recover', null, { method: 'POST', body: JSON.stringify({ email }) });
}

// Suppression définitive : les tables liées (profil, progression, messages, notifications) tombent en cascade.
async function deleteAuthUser(userId) {
  return supabaseRequest(`/auth/v1/admin/users/${encodeURIComponent(userId)}`, null, { method: 'DELETE' });
}

module.exports = {
  supabaseRequest,
  getSupabaseConfig,
  listUsersForAdmin,
  setUserBan,
  setUserModeration,
  requestPasswordReset,
  deleteAuthUser,
  addPostComment,
  deleteConversationForParticipants,
  deleteMessageForParticipants,
  getActionReceipt,
  getBattleData,
  getFeed,
  getLeaderboard,
  identityOf,
  parseClasse,
  getProfile,
  insertMessage,
  isConfigured,
  isSupabaseConfigured,
  loadProgress,
  overtakenPlayerIds,
  readResponse,
  refreshUserSession,
  startPasswordReset,
  confirmPasswordReset,
  runWithRequestContext,
  saveActionReceipt,
  saveProgress,
  signInUser,
  signOutUser,
  signUpUser,
  togglePostLike,
  updateProfile,
  verifyAccessToken,
  voteBattle,
};
