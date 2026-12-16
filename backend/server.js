const path = require('path');
const crypto = require('crypto');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(__dirname, './.env') });
dotenv.config({ path: path.resolve(__dirname, '../frontend/.env') });

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const contentService = require('./services/contentService');
const progressService = require('./services/progressService');
const progressionService = require('./services/progressionService');
const pushService = require('./services/pushService');
const notificationService = require('./services/notificationService');
const cursus = require('./services/cursus');
const adminService = require('./services/adminService');
const adminAuthService = require('./services/adminAuthService');
const controlService = require('./services/controlService');
const adminUserService = require('./services/adminUserService');
const warningService = require('./services/warningService');
const analyticsService = require('./services/analyticsService');
const partnerService = require('./services/partnerService');
const feedbackService = require('./services/feedbackService');
const ratingService = require('./services/ratingService');
const kvStore = require('./services/kvStore');
const activityService = require('./services/activityService');

const app = express();
const PORT = process.env.PORT || 4000;

// Render place l'application derrière un proxy : sans cela toutes les requêtes auraient la même IP (limites de débit inutiles).
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: { policy: 'cross-origin' } }));

// CORS : liste blanche via CORS_ORIGINS (domaines séparés par des virgules). Sans variable, l'API reste ouverte (jeton Bearer, pas de cookies).
const allowedOrigins = (process.env.CORS_ORIGINS || '').split(',').map((o) => o.trim().replace(/\/$/, '')).filter(Boolean);
if (!allowedOrigins.length && process.env.NODE_ENV === 'production') {
  console.warn('[securite] CORS_ORIGINS non défini : toutes les origines sont acceptées.');
}
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || !allowedOrigins.length || allowedOrigins.includes(origin.replace(/\/$/, ''))) return callback(null, true);
      return callback(null, false);
    },
  }),
);
app.use(express.json({ limit: '2mb' }));

// Limites de débit (par IP). Réponse 429 en JSON avec l'en-tête Retry-After.
const limiter = (windowMs, limit, message, extra = {}) =>
  rateLimit({ windowMs, limit, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: message }, ...extra });
app.use('/api', limiter(60 * 1000, 300, 'Trop de requêtes, réessayez dans une minute.', { skip: (req) => req.path === '/health' }));
// Maintenance, lecture seule, inscriptions fermées : pilotés depuis le Centre de contrôle.
app.use('/api', controlService.gate);
const authLimiter = limiter(15 * 60 * 1000, 20, 'Trop de tentatives, réessayez dans quelques minutes.');
const writeLimiter = limiter(60 * 1000, 60, 'Vous publiez trop vite, patientez un instant.');
const progressLimiter = limiter(60 * 1000, 60, 'Trop d’actions enregistrées, patientez un instant.');
app.use((req, _res, next) => {
  progressService.runWithRequestContext(req.headers, next);
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'akademia-backend',
    persistenceConfigured: progressService.isConfigured(),
    supabaseConfigured: progressService.isSupabaseConfigured(),
    pushConfigured: pushService.isConfigured(),
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/cursus', (_req, res) => {
  res.json(cursus.data);
});

app.get('/api/theme', (req, res) => {
  const filiere = progressionService.normalizeFiliere(req.query.filiere);
  const theme = req.query.programme || req.query.annee
    ? cursus.themeFor(req.query.programme, req.query.annee, filiere)
    : progressionService.themeForFiliere(filiere);
  res.json({
    filiere,
    theme,
    defaultTheme: progressionService.DEFAULT_THEME,
    filieres: Object.values(progressionService.FILIERES),
  });
});

// ==================== ADMINISTRATION & MONITORING FRONTEND ====================
// Accès réservé : jeton de session signé obtenu via POST /api/admin/login (mot de passe + 2FA TOTP si ADMIN_TOTP_SECRET est défini).
// Sans ADMIN_PASSWORD défini, l'administration est désactivée (refus par défaut).
function requireAdmin(req, res, next) {
  res.set('Cache-Control', 'no-store');
  const auth = adminAuthService.verifyRequestAuth(req.headers.authorization);
  if (auth.ok) {
    req.adminToken = auth.token;
    return next();
  }
  if (auth.status === 401 && !auth.totpRequired) {
    res.set('WWW-Authenticate', 'Basic realm="Akademia administration", charset="UTF-8"');
  }
  return res.status(auth.status).json({
    error: auth.error,
    ...(auth.totpRequired !== undefined ? { totpRequired: auth.totpRequired } : {}),
  });
}
const adminLimiter = limiter(15 * 60 * 1000, 30, 'Trop de tentatives, réessayez plus tard.', { skipSuccessfulRequests: true });
const adminLoginLimiter = limiter(15 * 60 * 1000, 15, 'Trop de tentatives de connexion admin, réessayez plus tard.', { skipSuccessfulRequests: true });

app.get('/api/admin/auth/status', (_req, res) => {
  res.set('Cache-Control', 'no-store').json({
    configured: adminAuthService.isConfigured(),
    totpRequired: adminAuthService.isTotpRequired(),
  });
});

app.post('/api/admin/login', adminLoginLimiter, (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    const result = adminAuthService.login({
      password: req.body?.password,
      totp: req.body?.totp,
      ip: req.ip,
    });
    controlService.log('securite', `Connexion au Centre de contrôle${result.totpRequired ? ' (2FA TOTP vérifiée)' : ''}`);
    return res.json(result);
  } catch (error) {
    if (error.retryAfterSec) res.set('Retry-After', String(error.retryAfterSec));
    if (error.status === 429) {
      controlService.log('securite', 'Tentatives répétées bloquées sur la connexion admin');
    }
    return res.status(error.status || 401).json({
      error: error.message,
      ...(error.totpRequired ? { totpRequired: true } : {}),
    });
  }
});

app.post('/api/admin/logout', (req, res) => {
  res.set('Cache-Control', 'no-store');
  const bearer = String(req.headers.authorization || '').match(/^Bearer\s+(.+)$/i);
  if (bearer) adminAuthService.revokeSessionToken(bearer[1].trim());
  res.json({ ok: true });
});

app.get('/api/admin/stats', adminLimiter, requireAdmin, async (_req, res, next) => {
  try {
    const stats = await adminService.getAdminStats();
    res.json(stats);
  } catch (error) {
    next(error);
  }
});

// État public (bannière, maintenance) lu par l'application ; aucune donnée d'administration.
app.get('/api/status', (_req, res) => {
  res.set('Cache-Control', 'no-store').json(controlService.publicStatus());
});

// Boîte à idées : le bandeau « Équipe Akademia » demande des propositions d'amélioration (désactivable depuis le Centre de contrôle).
const feedbackLimiter = limiter(60 * 60 * 1000, 6, 'Merci pour toutes ces idées ! Faites une petite pause : vous pourrez nous en envoyer d’autres dans une heure.');
app.get('/api/feedback/config', async (_req, res, next) => {
  try {
    res.set('Cache-Control', 'no-store').json({ enabled: await feedbackService.isEnabled() });
  } catch (error) {
    next(error);
  }
});

// Ouvert aux visiteurs comme aux élèves : si un jeton valide est fourni, la proposition est rattachée au compte.
app.post('/api/feedback', feedbackLimiter, async (req, res, next) => {
  try {
    let user = null;
    const bearer = req.headers.authorization?.match(/^Bearer\s+(.+)$/i);
    if (bearer) user = await progressService.verifyAccessToken(bearer[1]).catch(() => null);
    res.status(201).json(await feedbackService.submit(req.body || {}, { user }));
  } catch (error) {
    if (error.status) return res.status(error.status).json({ error: error.message });
    return next(error);
  }
});

// Idées déjà proposées par d'autres élèves (anonymisées), pour voter plutôt que de proposer un doublon.
app.get('/api/feedback/public', async (req, res, next) => {
  try {
    const bearer = req.headers.authorization?.match(/^Bearer\s+(.+)$/i);
    const user = bearer ? await progressService.verifyAccessToken(bearer[1]).catch(() => null) : null;
    res.set('Cache-Control', 'no-store').json(await feedbackService.listPublic({ userId: user?.id ?? null }));
  } catch (error) {
    if (error.status) return res.status(error.status).json({ error: error.message });
    return next(error);
  }
});

app.post('/api/feedback/:id/vote', requireUser, writeLimiter, async (req, res, next) => {
  try {
    res.json(await feedbackService.vote(req.params.id, req.auth.user.id));
  } catch (error) {
    if (error.status) return res.status(error.status).json({ error: error.message });
    return next(error);
  }
});

app.get('/api/admin/controls', adminLimiter, requireAdmin, (_req, res) => {
  res.json({ controls: controlService.get(), audit: controlService.getAudit(60) });
});

app.patch('/api/admin/controls', adminLimiter, requireAdmin, async (req, res, next) => {
  try {
    const wasFrozen = controlService.get().leaderboardFrozen;
    const controls = controlService.update(req.body || {});
    if (controls.leaderboardFrozen && !wasFrozen) {
      const [leaderboard, battle] = await Promise.all([
        progressService.getLeaderboard(null, 5000).catch(() => []),
        progressService.getBattleData(new Date()).catch(() => null),
      ]);
      await controlService.freezeLeaderboard({ leaderboard, battle });
    }
    res.json({ controls, audit: controlService.getAudit(60) });
  } catch (error) {
    if (error.status) return res.status(error.status).json({ error: error.message });
    return next(error);
  }
});

app.post('/api/admin/broadcast', adminLimiter, requireAdmin, async (req, res, next) => {
  const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 80) : '';
  const body = typeof req.body?.body === 'string' ? req.body.body.trim().slice(0, 240) : '';
  const url = typeof req.body?.url === 'string' && /^\/(?!\/)[\w\-/?=&%.#]*$/.test(req.body.url) ? req.body.url : '/';
  if (!title || !body) return res.status(400).json({ error: 'Un titre et un message sont requis.' });
  try {
    const users = await progressService.listUsersForAdmin();
    if (!users) return res.status(503).json({ error: 'Diffusion indisponible : clé de service Supabase non configurée.' });
    const ids = users.map((u) => u.id).filter(Boolean);
    const result = await notificationService.notifyUsers(ids, { kind: 'announce', title, body, url });
    controlService.log('diffusion', `« ${title} » envoyée à ${ids.length} compte(s) (boîte ${result.inbox}, push ${result.push})`);
    res.json({ recipients: ids.length, ...result });
  } catch (error) {
    next(error);
  }
});

const adminRoute = (handler) => async (req, res, next) => {
  try {
    res.json(await handler(req));
  } catch (error) {
    if (error.status) return res.status(error.status).json({ error: error.message });
    return next(error);
  }
};
app.get('/api/admin/users', adminLimiter, requireAdmin, adminRoute((req) => adminUserService.queryUsers(req.query)));
app.get('/api/admin/users/export.csv', adminLimiter, requireAdmin, async (_req, res, next) => {
  try {
    const csv = await adminUserService.exportCsv();
    res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="akademia-comptes.csv"', 'Cache-Control': 'no-store' }).send(csv);
  } catch (error) {
    if (error.status) return res.status(error.status).json({ error: error.message });
    return next(error);
  }
});
app.post('/api/admin/users/bulk', adminLimiter, requireAdmin, adminRoute((req) => adminUserService.bulk(req.body?.ids, req.body?.action, req.body?.params || {})));
app.get('/api/admin/users/:id', adminLimiter, requireAdmin, adminRoute((req) => adminUserService.getUser(req.params.id)));
app.post('/api/admin/users/:id/suspend', adminLimiter, requireAdmin, adminRoute((req) => adminUserService.suspend(req.params.id, req.body?.days, { reason: req.body?.reason })));
app.post('/api/admin/users/:id/ban', adminLimiter, requireAdmin, adminRoute((req) => adminUserService.ban(req.params.id, req.body?.reason)));
app.post('/api/admin/users/:id/warn', adminLimiter, requireAdmin, adminRoute((req) => adminUserService.warn(req.params.id, req.body?.reason)));
app.post('/api/admin/users/:id/clear-warnings', adminLimiter, requireAdmin, adminRoute((req) => adminUserService.clearWarnings(req.params.id)));
app.patch('/api/admin/users/:id', adminLimiter, requireAdmin, adminRoute((req) => adminUserService.updateProfile(req.params.id, req.body || {})));
app.post('/api/admin/users/:id/reset-progress', adminLimiter, requireAdmin, adminRoute((req) => adminUserService.resetProgress(req.params.id)));
app.post('/api/admin/users/:id/password-reset', adminLimiter, requireAdmin, adminRoute((req) => adminUserService.sendPasswordReset(req.params.id)));
app.post('/api/admin/users/:id/notify', adminLimiter, requireAdmin, adminRoute((req) => adminUserService.notifyUser(req.params.id, req.body || {})));
app.delete('/api/admin/users/:id', adminLimiter, requireAdmin, adminRoute((req) => adminUserService.deleteUser(req.params.id, req.body?.confirm)));
app.post('/api/admin/users/:id/xp', adminLimiter, requireAdmin, adminRoute((req) => adminUserService.grantXp(req.params.id, req.body?.amount)));

app.get('/api/admin/analytics', adminLimiter, requireAdmin, adminRoute((req) => analyticsService.report(req.query.days)));
app.get('/api/admin/activity', adminLimiter, requireAdmin, adminRoute((req) => adminUserService.activityOverview(req.query.days)));
app.get('/api/admin/activity/:id', adminLimiter, requireAdmin, adminRoute((req) => adminUserService.activityJournal(req.params.id, req.query.days)));
app.get('/api/admin/partners', adminLimiter, requireAdmin, adminRoute(async () => ({ partners: await partnerService.list(), storage: kvStore.status() })));
app.post('/api/admin/partners', adminLimiter, requireAdmin, adminRoute(async (req) => {
  const created = await partnerService.create(req.body || {});
  controlService.log('partenaire', `Campagne « ${created.name} » créée (${created.placement})`);
  return created;
}));
app.patch('/api/admin/partners/:id', adminLimiter, requireAdmin, adminRoute(async (req) => {
  const updated = await partnerService.update(req.params.id, req.body || {});
  controlService.log('partenaire', `Campagne « ${updated.name} » modifiée`);
  return updated;
}));
app.delete('/api/admin/partners/:id', adminLimiter, requireAdmin, adminRoute(async (req) => {
  const gone = await partnerService.remove(req.params.id);
  controlService.log('partenaire', `Campagne « ${gone.name} » supprimée`);
  return gone;
}));
app.get('/api/admin/feedback', adminLimiter, requireAdmin, adminRoute((req) => feedbackService.list(req.query)));
app.get('/api/admin/feedback/summary', adminLimiter, requireAdmin, adminRoute(() => feedbackService.summary()));
app.patch('/api/admin/feedback/settings', adminLimiter, requireAdmin, adminRoute(async (req) => {
  const result = await feedbackService.setEnabled(req.body?.enabled);
  controlService.log('suggestions', `Bandeau « Équipe Akademia » ${result.enabled ? 'activé' : 'désactivé'}`);
  return result;
}));
app.patch('/api/admin/feedback/:id', adminLimiter, requireAdmin, adminRoute((req) => feedbackService.update(req.params.id, req.body || {})));
app.delete('/api/admin/feedback/:id', adminLimiter, requireAdmin, adminRoute(async (req) => {
  const gone = await feedbackService.remove(req.params.id);
  controlService.log('suggestions', `Proposition supprimée${gone.username ? ` (de « ${gone.username} »)` : ''}`);
  return gone;
}));
// Réponse de l'équipe : arrive dans la boîte de notifications de l'élève qui a écrit (compte connecté uniquement).
app.post('/api/admin/feedback/:id/reply', adminLimiter, requireAdmin, adminRoute(async (req) => {
  const item = await feedbackService.find(req.params.id);
  if (!item) { const e = new Error('Proposition introuvable.'); e.status = 404; throw e; }
  if (!item.user?.id) { const e = new Error('Cette proposition vient d’un visiteur sans compte : impossible de lui répondre ici.'); e.status = 400; throw e; }
  const body = typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 240) : '';
  if (body.length < 3) { const e = new Error('Écris un petit mot à envoyer.'); e.status = 400; throw e; }
  const result = await notificationService.notifyUsers([item.user.id], { kind: 'announce', title: 'Un mot de l’équipe Akademia', body, url: '/' });
  const updated = await feedbackService.markReplied(item.id);
  controlService.log('suggestions', `Réponse envoyée à « ${item.user.username} »`);
  return { item: updated, ...result };
}));
app.get('/admin', adminLimiter, requireAdmin, async (_req, res, next) => {
  try {
    const stats = await adminService.getAdminStats();
    const html = adminService.renderAdminHtml(stats);
    res.type('text/html; charset=utf-8').send(html);
  } catch (error) {
    next(error);
  }
});

// ==================== AUTHENTIFICATION EMAIL / MOT DE PASSE ====================
app.post('/api/auth/signup', authLimiter, async (req, res, next) => {
  try {
    const result = await progressService.signUpUser({
      email: req.body?.email,
      password: req.body?.password,
      username: req.body?.username,
      filiere: req.body?.filiere,
      annee: req.body?.annee,
      programme: req.body?.programme,
    });
    res.status(201).json(result);
  } catch (error) {
    if (error.status) return res.status(error.status).json({ error: error.message });
    return next(error);
  }
});

app.post('/api/auth/signin', authLimiter, async (req, res, next) => {
  try {
    const result = await progressService.signInUser({
      email: req.body?.email,
      password: req.body?.password,
    });
    res.json(result);
  } catch (error) {
    if (error.status) return res.status(error.status).json({ error: error.message });
    return next(error);
  }
});

app.post('/api/auth/refresh', async (req, res, next) => {
  try {
    const result = await progressService.refreshUserSession(req.body?.refreshToken);
    res.json(result);
  } catch (error) {
    if (error.status) return res.status(error.status).json({ error: error.message });
    return next(error);
  }
});

app.post('/api/auth/signout', async (req, res, next) => {
  try {
    const match = req.headers.authorization?.match(/^Bearer\s+(.+)$/i);
    if (match) await progressService.signOutUser(match[1]);
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

// Mot de passe oublié, étape 1/2 : envoie un code à 6 chiffres par e-mail.
app.post('/api/auth/forgot-password', authLimiter, async (req, res, next) => {
  try {
    const result = await progressService.startPasswordReset(req.body?.email);
    res.json(result);
  } catch (error) {
    if (error.status) return res.status(error.status).json({ error: error.message });
    return next(error);
  }
});

// Mot de passe oublié, étape 2/2 : vérifie le code et applique le nouveau mot de passe.
app.post('/api/auth/forgot-password/verify', authLimiter, async (req, res, next) => {
  try {
    const result = await progressService.confirmPasswordReset({
      email: req.body?.email,
      code: req.body?.code,
      newPassword: req.body?.newPassword,
    });
    res.json(result);
  } catch (error) {
    if (error.status) return res.status(error.status).json({ error: error.message });
    return next(error);
  }
});

async function requireUser(req, res, next) {
  const match = req.headers.authorization?.match(/^Bearer\s+(.+)$/i);
  if (!match) return res.status(401).json({ error: 'Authentification requise' });
  try {
    const user = await progressService.verifyAccessToken(match[1]);
    if (!user) return res.status(401).json({ error: 'Session invalide ou expirée' });
    req.auth = { user, accessToken: match[1] };
    return next();
  } catch (error) {
    return next(error);
  }
}

// ==================== CONTENU DES MODULES ====================
app.get('/api/modules', (_req, res) => {
  res.json(contentService.getModules());
});

app.get('/api/modules/:moduleId', (req, res) => {
  const module = contentService.getModule(req.params.moduleId);
  if (!module) {
    return res.status(404).json({ error: 'Module introuvable' });
  }
  return res.json(module);
});

app.get('/api/modules/:moduleId/chapters/:chapterFile', (req, res) => {
  const content = contentService.getChapter(req.params.moduleId, req.params.chapterFile);
  if (content === null) {
    return res.status(404).json({ error: 'Chapitre introuvable' });
  }
  return res.type('text/markdown').send(content);
});

app.get('/api/modules/:moduleId/quiz', (req, res) => {
  res.json(contentService.getQuiz(req.params.moduleId));
});

app.get('/api/modules/:moduleId/cards', (req, res) => {
  res.json(contentService.getCards(req.params.moduleId));
});

app.get('/api/modules/:moduleId/formations', (req, res) => {
  res.json(contentService.getFormations(req.params.moduleId));
});

app.get('/api/modules/:moduleId/quests', (req, res) => {
  res.json(contentService.getQuests(req.params.moduleId));
});

app.get('/api/modules/:moduleId/exams-index', (req, res) => {
  res.json(contentService.getExamIndex(req.params.moduleId));
});

// Notes en étoiles (chapitre, formation, quête) : une note par élève et par contenu, moyenne affichée à tous.
app.get('/api/modules/:moduleId/ratings', async (req, res, next) => {
  try {
    const bearer = req.headers.authorization?.match(/^Bearer\s+(.+)$/i);
    const user = bearer ? await progressService.verifyAccessToken(bearer[1]).catch(() => null) : null;
    res.json(await ratingService.summary(req.params.moduleId, user?.id ?? null));
  } catch (error) {
    if (error.status) return res.status(error.status).json({ error: error.message });
    return next(error);
  }
});

app.post('/api/modules/:moduleId/ratings', requireUser, writeLimiter, async (req, res, next) => {
  try {
    res.json(
      await ratingService.rate(req.auth.user.id, {
        moduleId: req.params.moduleId,
        type: req.body?.type,
        itemId: req.body?.itemId,
        stars: req.body?.stars,
      }),
    );
  } catch (error) {
    if (error.status) return res.status(error.status).json({ error: error.message });
    return next(error);
  }
});

app.get('/api/modules/:moduleId/exams/:examNumber', (req, res) => {
  const exam = contentService.getExam(req.params.moduleId, req.params.examNumber);
  if (!exam) {
    return res.status(404).json({ error: 'Épreuve introuvable' });
  }
  return res.json(exam);
});

// ==================== PROFIL, CLASSEMENT, ACTUALITÉS & PROGRESSION ====================
app.get('/api/me', requireUser, async (req, res, next) => {
  try {
    const [profile, state] = await Promise.all([
      progressService.getProfile(req.auth.accessToken, req.auth.user.id).catch(() => null),
      progressService.loadProgress(req.auth.accessToken, req.auth.user.id).catch(() => null),
    ]);
    const identity = progressService.identityOf({
      programme: profile?.programme ?? req.auth.user.programme,
      annee: profile?.annee ?? req.auth.user.annee,
      filiere: state?.filiere ?? profile?.filiere ?? req.auth.user.filiere,
    });
    const { filiere, theme } = identity;
    const username =
      profile?.username ||
      req.auth.user.username ||
      req.auth.user.user_metadata?.username ||
      (req.auth.user.email ? req.auth.user.email.split('@')[0] : 'Étudiant');

    if (!state) {
      const initialState = {
        ...progressionService.defaultState(),
        filiere,
        theme,
      };
      await progressService
        .saveProgress(req.auth.accessToken, req.auth.user.id, initialState)
        .catch(() => {});
    }

    res.json({
      id: req.auth.user.id,
      email: profile?.email || req.auth.user.email,
      username,
      ...identity,
    });
  } catch (error) {
    next(error);
  }
});

app.patch('/api/me', requireUser, writeLimiter, async (req, res, next) => {
  try {
    const updated = await progressService.updateProfile(req.auth.accessToken, req.auth.user.id, {
      username: req.body?.username,
      filiere: req.body?.filiere,
      annee: req.body?.annee,
      programme: req.body?.programme,
    });
    res.json(updated);
  } catch (error) {
    if (error.status) return res.status(error.status).json({ error: error.message });
    return next(error);
  }
});

// ---- Audience (sans cookie) et emplacements « Partenaire » ----
// Le navigateur envoie un simple texte (sendBeacon) : pas de requête préliminaire CORS à gérer.
app.post('/api/analytics/hit', express.text({ type: '*/*', limit: '1kb' }), async (req, res) => {
  try {
    let body = req.body;
    if (typeof body === 'string') body = JSON.parse(body);
    if (req.get('DNT') !== '1') await analyticsService.record({ path: body?.path, ip: req.ip, ua: req.get('user-agent') || '' });
  } catch {
    /* mesure d'audience : on n'échoue jamais pour l'élève */
  }
  res.status(204).end();
});
app.get('/api/partners/slot', async (req, res, next) => {
  try {
    const partner = await partnerService.pick(String(req.query.placement || ''), { ua: req.get('user-agent') || '' });
    res.set('Cache-Control', 'no-store').json({ partner });
  } catch (error) {
    next(error);
  }
});
app.get('/api/partners/:id/click', async (req, res, next) => {
  try {
    const url = adminUserService.UUID.test(req.params.id) ? await partnerService.click(req.params.id, { ua: req.get('user-agent') || '' }) : null;
    if (!url) return res.status(404).json({ error: 'Lien indisponible.' });
    return res.set('Cache-Control', 'no-store').redirect(302, url);
  } catch (error) {
    return next(error);
  }
});

// Journal d'activité : le navigateur envoie par lots les pages visitées et le temps actif passé dessus.
// L'identifiant du compte vient toujours du jeton vérifié, jamais du contenu de la requête.
app.post('/api/me/activity', requireUser, writeLimiter, async (req, res, next) => {
  try {
    await activityService.record(req.auth.user.id, req.body?.visits);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

// Avertissements de modération à afficher en plein écran à l'élève concerné.
app.get('/api/me/warnings', requireUser, (req, res) => {
  res.set('Cache-Control', 'no-store').json({ warnings: warningService.pending(req.auth.user.moderation) });
});
app.post('/api/me/warnings/ack', requireUser, writeLimiter, async (req, res, next) => {
  try {
    const ids = Array.isArray(req.body?.ids) ? req.body.ids.slice(0, 20).map(String) : null;
    res.json({ warnings: await warningService.acknowledge(req.auth.user.id, req.auth.user.moderation, ids) });
  } catch (error) {
    next(error);
  }
});

app.get('/api/leaderboard', requireUser, async (req, res, next) => {
  try {
    res.set('Cache-Control', 'no-store');
    const frozen = await controlService.getFrozenLeaderboard({
      limit: req.query.limit,
      classe: req.query.classe,
      annee: req.query.annee,
      parseClasse: progressService.parseClasse,
    });
    if (frozen !== null) return res.json(frozen);
    const key = JSON.stringify([req.query.limit, req.query.classe, req.query.annee]);
    return res.json(
      await controlService.leaderboardSnapshot(key, () =>
        progressService.getLeaderboard(req.auth.accessToken, req.query.limit, {
          classe: req.query.classe,
          annee: req.query.annee,
        }),
      ),
    );
  } catch (error) {
    return next(error);
  }
});

app.get('/api/battle', async (req, res, next) => {
  try {
    res.set('Cache-Control', 'no-store');
    const frozenBattle = await controlService.getFrozenBattle();
    if (frozenBattle !== null) return res.json(frozenBattle);
    return res.json(await progressService.getBattleData(new Date(), req.query.annee));
  } catch (error) {
    return next(error);
  }
});

app.get('/api/push/config', (_req, res) => {
  res.json({
    enabled: pushService.isConfigured(),
    publicKey: pushService.isConfigured() ? pushService.vapidPublicKey : null,
  });
});

app.post('/api/push/subscriptions', requireUser, writeLimiter, async (req, res, next) => {
  try {
    await pushService.saveSubscription(req.auth.user.id, req.body?.subscription);
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

app.delete('/api/push/subscriptions', requireUser, writeLimiter, async (req, res, next) => {
  try {
    await pushService.removeSubscription(req.auth.user.id, req.body?.endpoint);
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

app.get('/api/notifications', requireUser, async (req, res, next) => {
  try {
    res.json(await notificationService.listForUser(req.auth.user.id, req.query.limit));
  } catch (error) {
    // Table absente (migration non exécutée) : la boîte reste simplement vide.
    if (error.status === 404 || error.status === 400) return res.json({ items: [], unread: 0 });
    return next(error);
  }
});

app.post('/api/notifications/read', requireUser, writeLimiter, async (req, res, next) => {
  try {
    await notificationService.markRead(req.auth.user.id, req.body?.ids);
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

app.delete('/api/notifications', requireUser, writeLimiter, async (req, res, next) => {
  try {
    await notificationService.deleteForUser(req.auth.user.id, req.body?.ids);
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

// Déclenché toutes les heures par un planificateur externe (voir .github/workflows/rappels.yml).
app.post('/api/cron/tick', async (req, res, next) => {
  const secret = process.env.CRON_SECRET;
  if (!secret) return res.status(503).json({ error: 'CRON_SECRET non configuré.' });
  const given = Buffer.from(String(req.headers['x-cron-secret'] || ''));
  const expected = Buffer.from(secret);
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) {
    return res.status(401).json({ error: 'Non autorisé.' });
  }
  try {
    res.json(await notificationService.runScheduledJobs());
  } catch (error) {
    next(error);
  }
});

app.post('/api/messages', requireUser, writeLimiter, async (req, res, next) => {
  const recipientId = req.body?.recipientId;
  const body = typeof req.body?.body === 'string' ? req.body.body.trim() : '';
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      recipientId || '',
    ) ||
    recipientId === req.auth.user.id ||
    !body ||
    body.length > 2000
  ) {
    return res.status(400).json({ error: 'Destinataire ou message invalide.' });
  }
  try {
    const message = await progressService.insertMessage(
      req.auth.accessToken,
      req.auth.user.id,
      recipientId,
      body,
    );
    if (!message) return res.status(502).json({ error: 'Le message n’a pas pu être enregistré.' });
    res.status(201).json(message);
    void (async () => {
      try {
        const sender = await progressService.getProfile(req.auth.accessToken, req.auth.user.id);
        await pushService.notifyMessage(
          recipientId,
          req.auth.user.id,
          sender?.username || 'Un joueur',
          message.body,
        );
      } catch (error) {
        console.error('Push message failed:', error.message || error);
      }
    })();
  } catch (error) {
    next(error);
  }
});

app.delete('/api/messages/conversations/:partnerId', requireUser, async (req, res, next) => {
  const { partnerId } = req.params;
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      partnerId,
    ) ||
    partnerId === req.auth.user.id
  ) {
    return res.status(400).json({ error: 'Discussion invalide.' });
  }
  try {
    const deleted = await progressService.deleteConversationForParticipants(
      req.auth.accessToken,
      req.auth.user.id,
      partnerId,
    );
    res.json({ ok: true, deleted });
  } catch (error) {
    next(error);
  }
});

app.delete('/api/messages/:messageId', requireUser, async (req, res, next) => {
  const { messageId } = req.params;
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      messageId,
    )
  ) {
    return res.status(400).json({ error: 'Message invalide.' });
  }
  try {
    const deleted = await progressService.deleteMessageForParticipants(
      req.auth.accessToken,
      req.auth.user.id,
      messageId,
    );
    if (!deleted) return res.status(404).json({ error: 'Message introuvable ou accès refusé.' });
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

app.get('/api/feed', requireUser, async (req, res, next) => {
  try {
    res.json(await progressService.getFeed(req.auth.user.id));
  } catch (error) {
    next(error);
  }
});

app.post('/api/feed/:postId/like', requireUser, writeLimiter, async (req, res, next) => {
  try {
    res.json(await progressService.togglePostLike(req.auth.user.id, req.params.postId));
  } catch (error) {
    if (error.status) return res.status(error.status).json({ error: error.message });
    return next(error);
  }
});

app.post('/api/feed/:postId/comments', requireUser, writeLimiter, async (req, res, next) => {
  try {
    res
      .status(201)
      .json(await progressService.addPostComment(req.auth.user.id, req.params.postId, req.body?.text));
  } catch (error) {
    if (error.status) return res.status(error.status).json({ error: error.message });
    return next(error);
  }
});

app.post('/api/battle/vote', requireUser, async (req, res, next) => {
  try {
    res.json(await progressService.voteBattle(req.auth.user.id, req.body?.camp));
  } catch (error) {
    if (error.status) return res.status(error.status).json({ error: error.message });
    return next(error);
  }
});

app.get('/api/progress', requireUser, async (req, res, next) => {
  try {
    const [loaded, profile] = await Promise.all([
      progressService.loadProgress(req.auth.accessToken, req.auth.user.id),
      progressService.getProfile(req.auth.accessToken, req.auth.user.id).catch(() => null),
    ]);
    const baseState = loaded || progressionService.defaultState();
    const identity = progressService.identityOf({
      programme: profile?.programme ?? req.auth.user.programme,
      annee: profile?.annee ?? req.auth.user.annee,
      filiere: baseState.filiere ?? profile?.filiere ?? req.auth.user.filiere,
    });
    const state = {
      ...baseState,
      filiere: identity.filiere,
      theme: identity.theme,
    };
    if (!loaded) {
      await progressService
        .saveProgress(req.auth.accessToken, req.auth.user.id, state)
        .catch(() => {});
    }
    res.json({ state, filiere: state.filiere, theme: state.theme });
  } catch (error) {
    next(error);
  }
});

// Verrou par utilisateur : sérialise les mutations de progression pour empêcher les courses concurrentes (race conditions).
const userProgressLocks = new Map();
function withUserProgressLock(userId, task) {
  const prev = userProgressLocks.get(userId) || Promise.resolve();
  const next = prev.then(task, task);
  const cleanup = next.then(
    () => { if (userProgressLocks.get(userId) === cleanup) userProgressLocks.delete(userId); },
    () => { if (userProgressLocks.get(userId) === cleanup) userProgressLocks.delete(userId); },
  );
  userProgressLocks.set(userId, cleanup);
  return next;
}

app.post('/api/progress/actions', requireUser, progressLimiter, async (req, res, next) => {
  try {
    const rawActionId = req.body?.actionId;
    if (
      rawActionId !== undefined &&
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        String(rawActionId),
      )
    ) {
      return res.status(400).json({ error: 'Identifiant d’action invalide.' });
    }
    const actionId = rawActionId || crypto.randomUUID();
    const { finalResult, leaderboardBefore, cached } = await withUserProgressLock(req.auth.user.id, async () => {
      if (rawActionId) {
        const previousResult = await progressService.getActionReceipt(
          req.auth.accessToken,
          req.auth.user.id,
          actionId,
        );
        if (previousResult) return { finalResult: previousResult, leaderboardBefore: null, cached: true };
      }

      let lbBefore = null;
      if (notificationService.storageConfigured() && !controlService.get().leaderboardFrozen) {
        try {
          // « Dépassé » s'entend dans le classement de sa propre année.
          lbBefore = await progressService.getLeaderboard(
            req.auth.accessToken,
            1000,
            { classe: cursus.classCode(req.auth.user.programme, req.auth.user.annee) },
          );
        } catch {
          /* les notifications ne bloquent pas la progression */
        }
      }
      const current = await progressService.loadProgress(req.auth.accessToken, req.auth.user.id);
      const action = req.body?.action || req.body;
      const result = progressionService.applyAction(
        current || progressionService.defaultState(),
        action,
        contentService,
      );
      const savedState = await progressService.saveProgress(
        req.auth.accessToken,
        req.auth.user.id,
        result.state,
      );
      const computedResult = {
        ...result,
        state: savedState,
        filiere: savedState.filiere,
        theme: savedState.theme,
      };
      await progressService.saveActionReceipt(
        req.auth.accessToken,
        req.auth.user.id,
        actionId,
        computedResult,
      );
      return { finalResult: computedResult, leaderboardBefore: lbBefore, cached: false };
    });

    res.json(finalResult);
    if (!cached && leaderboardBefore) {
      void (async () => {
        try {
          const leaderboardAfter = await progressService.getLeaderboard(
            req.auth.accessToken,
            1000,
            { classe: cursus.classCode(req.auth.user.programme, req.auth.user.annee) },
          );
          const overtaken = progressService.overtakenPlayerIds(
            leaderboardBefore,
            leaderboardAfter,
            req.auth.user.id,
          );
          const oldRank = leaderboardBefore.findIndex((p) => p.id === req.auth.user.id);
          const newRank = leaderboardAfter.findIndex((p) => p.id === req.auth.user.id);
          await notificationService.notifyClimb(req.auth.user.id, oldRank, newRank);
          if (overtaken.length) {
            const profile = await progressService.getProfile(
              req.auth.accessToken,
              req.auth.user.id,
            );
            await notificationService.notifyOvertaken(overtaken, profile?.username || 'Un joueur');
          }
        } catch (error) {
          console.error('Push ranking failed:', error.message || error);
        }
      })();
    }
  } catch (error) {
    if (error.status) return next(error);
    return res.status(400).json({ error: error.message || 'Action invalide' });
  }
});

app.post('/api/progress/import', requireUser, progressLimiter, async (req, res, next) => {
  try {
    const outcome = await withUserProgressLock(req.auth.user.id, async () => {
      const current = await progressService.loadProgress(req.auth.accessToken, req.auth.user.id);
      const isFresh =
        !current ||
        (current.xp === 0 &&
          (!Array.isArray(current.attempts) || current.attempts.length === 0) &&
          Object.keys(current.chaptersRead || {}).length === 0 &&
          Object.keys(current.formations || {}).length === 0 &&
          Object.keys(current.quests || {}).length === 0);
      if (!isFresh) return { conflict: true };
      const state = progressionService.importLegacyState(req.body?.state, contentService);
      const saved = await progressService.saveProgress(req.auth.accessToken, req.auth.user.id, state);
      return { conflict: false, state: saved };
    });
    if (outcome.conflict) return res.status(409).json({ error: 'Une progression existe déjà.' });
    return res.json({ state: outcome.state });
  } catch (error) {
    return next(error);
  }
});

// Synchronisation : ne fait JAMAIS confiance à l'XP, aux badges ni aux compteurs envoyés par le client.
// L'état calculé par le serveur via /api/progress/actions reste l'unique source de vérité.
app.post('/api/progress/sync', requireUser, progressLimiter, async (req, res, next) => {
  try {
    if (!req.body?.state || typeof req.body.state !== 'object' || Array.isArray(req.body.state)) {
      return res.status(400).json({ error: 'État de progression invalide.' });
    }
    const responseState = await withUserProgressLock(req.auth.user.id, async () => {
      const current = await progressService.loadProgress(req.auth.accessToken, req.auth.user.id);
      const base = current ? progressionService.normalizeState(current) : progressionService.defaultState();
      const rawGoal = Number(req.body.state.dailyGoal);
      const nextGoal = Number.isInteger(rawGoal) && rawGoal >= 20 && rawGoal <= 500 ? rawGoal : base.dailyGoal;
      const incomingFiliere = progressionService.normalizeFiliere(req.body.state.filiere);
      const nextFiliere = base.filiere || incomingFiliere || null;
      const changed = !current || nextGoal !== base.dailyGoal || nextFiliere !== base.filiere;
      const safeState = {
        ...base,
        dailyGoal: nextGoal,
        filiere: nextFiliere,
        theme: progressionService.themeForFiliere(nextFiliere),
      };
      if (!changed) return safeState;
      return progressService.saveProgress(req.auth.accessToken, req.auth.user.id, safeState);
    });
    return res.json({ state: responseState });
  } catch (error) {
    return next(error);
  }
});

async function handleResetProgress(req, res, next) {
  try {
    const saved = await withUserProgressLock(req.auth.user.id, async () => {
      const current = await progressService.loadProgress(req.auth.accessToken, req.auth.user.id);
      const state = {
        ...progressionService.defaultState(),
        filiere: progressionService.normalizeFiliere(current?.filiere),
        theme: current?.theme ?? progressionService.DEFAULT_THEME,
      };
      return progressService.saveProgress(req.auth.accessToken, req.auth.user.id, state);
    });
    res.json({ ok: true, state: saved });
  } catch (error) {
    next(error);
  }
}

app.delete('/api/progress', requireUser, progressLimiter, handleResetProgress);
app.post('/api/progress/reset', requireUser, progressLimiter, handleResetProgress);

app.use((err, _req, res, _next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Corps de requête JSON invalide' });
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Requête trop volumineuse' });
  console.error(err.message || err);
  res
    .status(err.status || 500)
    .json({ error: err.status === 503 ? err.message : 'Erreur serveur interne' });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Akademia backend listening on http://localhost:${PORT}`);
    // À chaque démarrage (donc après chaque déploiement) : annonce les modules et formations ajoutés.
    void notificationService
      .announceNewContent()
      .then((r) => console.log('[notifications] nouveautés :', JSON.stringify(r)))
      .catch((e) => console.warn('[notifications] nouveautés impossibles :', e.message));
  });
}

module.exports = app;
