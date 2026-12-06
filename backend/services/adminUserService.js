const crypto = require('crypto');
const progressService = require('./progressService');
const progressionService = require('./progressionService');
const controlService = require('./controlService');
const notificationService = require('./notificationService');
const cursus = require('./cursus');
const activityService = require('./activityService');

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SUSPENSION_HOURS = { 1: 24, 7: 24 * 7, 30: 24 * 30, permanent: 24 * 365 * 100 };

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function isBanned(bannedUntil) {
  return Boolean(bannedUntil) && Date.parse(bannedUntil) > Date.now();
}

const MAX_WARNINGS = 20;
const PERMANENT_MS = 20 * 365 * 24 * 3600 * 1000;

// Dossier de modération d'un compte : avertissements, suspension en cours, bannissement.
function dossier(user) {
  const m = user.moderation && typeof user.moderation === 'object' ? user.moderation : {};
  return { warnings: Array.isArray(m.warnings) ? m.warnings : [], suspension: m.suspension || null, ban: m.ban || null };
}

// 'banned' = bannissement définitif ; 'suspended' = suspension temporaire ; sinon 'active'.
function statusOf(user) {
  if (!isBanned(user.bannedUntil)) return 'active';
  return Date.parse(user.bannedUntil) - Date.now() > PERMANENT_MS || dossier(user).ban ? 'banned' : 'suspended';
}

function cleanReason(reason) {
  const text = typeof reason === 'string' ? reason.trim().replace(/\s+/g, ' ').slice(0, 300) : '';
  if (text.length < 3) throw httpError(400, 'Un motif est requis (3 caractères minimum).');
  return text;
}

function summary(user) {
  return {
    id: user.id,
    username: user.username || '—',
    email: user.email || null,
    programme: user.programme,
    annee: user.annee,
    xp: user.xp ?? 0,
    level: user.level ?? 1,
    streak: user.streak ?? 0,
    createdAt: user.createdAt || null,
    suspended: isBanned(user.bannedUntil),
    status: statusOf(user),
    warnings: dossier(user).warnings.length,
    bannedUntil: isBanned(user.bannedUntil) ? user.bannedUntil : null,
  };
}

async function allUsers() {
  const users = await progressService.listUsersForAdmin();
  if (!users) throw httpError(503, 'Gestion des comptes indisponible : clé de service Supabase non configurée.');
  return users;
}

async function listUsers(query = '', limit = 8) {
  const q = String(query || '').trim().toLowerCase().slice(0, 60);
  const users = await allUsers();
  return users
    .filter((u) => !q || `${u.username || ''} ${u.email || ''}`.toLowerCase().includes(q))
    .sort((a, b) => (b.xp ?? 0) - (a.xp ?? 0))
    .slice(0, Math.max(1, Math.min(Number(limit) || 8, 20)))
    .map(summary);
}

// Fiche en lecture seule : on regarde la progression d'un élève sans jamais prendre sa place.
async function getUser(id) {
  if (!UUID.test(String(id))) throw httpError(400, 'Identifiant de compte invalide.');
  const user = (await allUsers()).find((u) => u.id === id);
  if (!user) throw httpError(404, 'Compte introuvable.');
  const state = user.state || {};
  return {
    ...summary(user),
    bestStreak: state.bestStreak ?? 0,
    lastActive: state.lastActive || null,
    characterId: state.characterId || null,
    badges: Object.keys(state.badges || {}).length,
    chaptersRead: Object.values(state.chaptersRead || {}).reduce((n, list) => n + (Array.isArray(list) ? list.length : 0), 0),
    counters: state.counters || {},
    warningList: dossier(user).warnings.slice(-10).reverse(),
    suspension: dossier(user).suspension,
    ban: dossier(user).ban,
  };
}

// Suspension temporaire (1, 7, 30 jours), bannissement définitif ('permanent') ou levée (0). Le motif est obligatoire sauf à la levée.
async function suspend(id, days, { quiet = false, reason } = {}) {
  if (!UUID.test(String(id))) throw httpError(400, 'Identifiant de compte invalide.');
  const key = String(days);
  if (key !== '0' && !(key in SUSPENSION_HOURS)) throw httpError(400, 'Durée de suspension invalide (1, 7, 30, permanent ou 0).');
  const motif = key === '0' ? null : cleanReason(reason);
  const user = (await allUsers()).find((u) => u.id === id);
  if (!user) throw httpError(404, 'Compte introuvable.');
  const now = new Date().toISOString();
  const moderation = {
    ...dossier(user),
    suspension: key === '0' || key === 'permanent' ? null : { at: now, until: new Date(Date.now() + SUSPENSION_HOURS[key] * 3600_000).toISOString(), reason: motif },
    ban: key === 'permanent' ? { at: now, reason: motif } : null,
  };
  await progressService.setUserBan(id, key === '0' ? 0 : SUSPENSION_HOURS[key], moderation);
  if (!quiet) {
    controlService.log(
      'compte',
      key === '0'
        ? `Compte « ${user.username} » réactivé`
        : key === 'permanent'
          ? `Compte « ${user.username} » banni définitivement : ${motif}`
          : `Compte « ${user.username} » suspendu ${key} jour(s) : ${motif}`,
    );
  }
  return { id, suspended: key !== '0', status: key === '0' ? 'active' : key === 'permanent' ? 'banned' : 'suspended' };
}

const ban = (id, reason, options = {}) => suspend(id, 'permanent', { ...options, reason });

// Avertissement : conservé dans le dossier du compte ; l'élève le voit en plein écran, en rouge, à sa prochaine ouverture
// de l'application, jusqu'à ce qu'il confirme l'avoir lu. Volontairement absent de sa boîte de notifications.
async function warn(id, reason, { quiet = false } = {}) {
  const user = await findUser(id);
  const motif = cleanReason(reason);
  const entry = { id: crypto.randomUUID(), at: new Date().toISOString(), reason: motif, ackAt: null };
  const moderation = { ...dossier(user), warnings: [...dossier(user).warnings, entry].slice(-MAX_WARNINGS) };
  await progressService.setUserModeration(id, moderation);
  const count = moderation.warnings.length;
  if (!quiet) controlService.log('compte', `Avertissement n°${count} envoyé à « ${user.username} » : ${motif}`);
  return { id, count, escalate: count >= 3 };
}

async function clearWarnings(id) {
  const user = await findUser(id);
  await progressService.setUserModeration(id, { ...dossier(user), warnings: [] });
  controlService.log('compte', `Avertissements de « ${user.username} » effacés`);
  return { id, count: 0 };
}

// Octroi d'XP : n'ajoute que de l'XP (jamais retirée), le niveau suit ; badges et paliers de personnages à la prochaine action.
async function grantXp(id, amount, { quiet = false } = {}) {
  if (!UUID.test(String(id))) throw httpError(400, 'Identifiant de compte invalide.');
  const value = Number(amount);
  if (!Number.isInteger(value) || value < 1 || value > 10000) throw httpError(400, 'Montant d’XP invalide (entier de 1 à 10 000).');
  const state = await progressService.loadProgress(null, id);
  if (!state) throw httpError(404, 'Aucune progression pour ce compte.');
  const saved = await progressService.saveProgress(null, id, { ...state, xp: state.xp + value });
  if (!quiet) controlService.log('compte', `+${value} XP offerts au compte ${id.slice(0, 8)} (niveau ${progressionService.levelFromXp(saved.xp)})`);
  return { id, xp: saved.xp, level: progressionService.levelFromXp(saved.xp) };
}

const SORTS = {
  xp: (u) => u.xp ?? 0,
  level: (u) => u.level ?? 0,
  streak: (u) => u.streak ?? 0,
  created: (u) => Date.parse(u.createdAt) || 0,
  username: (u) => String(u.username || '').toLowerCase(),
};

// Liste complète : filtres (recherche, statut, programme, année), tri et pagination — sur tous les comptes.
async function queryUsers(options = {}) {
  const q = String(options.q || '').trim().toLowerCase().slice(0, 60);
  const status = ['active', 'suspended', 'banned'].includes(options.status) ? options.status : 'all';
  const sort = options.sort in SORTS ? options.sort : 'xp';
  const dir = options.order === 'asc' ? 1 : -1;
  const pageSize = Math.max(5, Math.min(Number(options.pageSize) || 20, 100));
  const users = await allUsers();
  const filtered = users
    .filter((u) => !q || `${u.username || ''} ${u.email || ''}`.toLowerCase().includes(q))
    .filter((u) => status === 'all' || statusOf(u) === status)
    .filter((u) => !options.programme || u.programme === options.programme)
    .filter((u) => !options.annee || Number(u.annee) === Number(options.annee))
    .sort((a, b) => {
      const x = SORTS[sort](a);
      const y = SORTS[sort](b);
      return (x > y ? 1 : x < y ? -1 : 0) * dir;
    });
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const page = Math.max(1, Math.min(Number(options.page) || 1, pages));
  return {
    users: filtered.slice((page - 1) * pageSize, page * pageSize).map(summary),
    total: filtered.length,
    page,
    pages,
    pageSize,
    counts: { all: users.length, suspended: users.filter((u) => statusOf(u) === 'suspended').length, banned: users.filter((u) => statusOf(u) === 'banned').length },
    programmes: cursus.data.programmes.map((p) => ({ id: p.id, label: p.name, annees: p.annees })),
  };
}

async function findUser(id) {
  if (!UUID.test(String(id))) throw httpError(400, 'Identifiant de compte invalide.');
  const user = (await allUsers()).find((u) => u.id === id);
  if (!user) throw httpError(404, 'Compte introuvable.');
  return user;
}

function cleanMessage({ title, body, url }) {
  const t = typeof title === 'string' ? title.trim().slice(0, 80) : '';
  const b = typeof body === 'string' ? body.trim().slice(0, 240) : '';
  if (!t || !b) throw httpError(400, 'Un titre et un message sont requis.');
  return { title: t, body: b, url: typeof url === 'string' && /^\/(?!\/)[\w\-/?=&%.#]*$/.test(url) ? url : '/' };
}

async function updateProfile(id, input = {}) {
  const user = await findUser(id);
  const patch = {};
  if (typeof input.username === 'string' && input.username.trim() && input.username.trim() !== user.username) patch.username = input.username.trim();
  if (input.programme !== undefined && input.programme !== user.programme) {
    if (!cursus.PROGRAMMES[input.programme]) throw httpError(400, 'Programme inconnu.');
    patch.programme = input.programme;
  }
  if (input.annee !== undefined && Number(input.annee) !== Number(user.annee)) {
    if (!cursus.isValidAnnee(Number(input.annee))) throw httpError(400, 'Année invalide.');
    patch.annee = Number(input.annee);
  }
  if (!Object.keys(patch).length) throw httpError(400, 'Aucune modification.');
  await progressService.updateProfile(null, id, patch);
  controlService.log('compte', `Profil de « ${user.username} » modifié (${Object.keys(patch).join(', ')})`);
  return { id, ...patch };
}

// Remise à zéro de la progression (XP, badges, séries…) : la filière et le profil sont conservés.
async function resetProgress(id, { quiet = false } = {}) {
  const user = await findUser(id);
  const state = await progressService.loadProgress(null, id);
  if (!state) throw httpError(404, 'Aucune progression pour ce compte.');
  const { state: next } = progressionService.applyAction(state, { type: 'reset' }, require('./contentService'));
  await progressService.saveProgress(null, id, next);
  if (!quiet) controlService.log('compte', `Progression de « ${user.username} » remise à zéro`);
  return { id, xp: next.xp };
}

async function sendPasswordReset(id) {
  const user = await findUser(id);
  if (!user.email) throw httpError(409, 'Ce compte n’a pas d’adresse e-mail.');
  await progressService.requestPasswordReset(user.email);
  controlService.log('compte', `E-mail de réinitialisation du mot de passe envoyé à « ${user.username} »`);
  return { id, sent: true };
}

async function notifyUser(id, message, { quiet = false } = {}) {
  const user = await findUser(id);
  const clean = cleanMessage(message);
  const result = await notificationService.notifyUsers([id], { kind: 'announce', ...clean });
  if (!quiet) controlService.log('compte', `Message « ${clean.title} » envoyé à « ${user.username} »`);
  return { id, ...result };
}

// Suppression définitive : l'administrateur doit retaper le pseudo exact.
async function deleteUser(id, confirm) {
  const user = await findUser(id);
  if (String(confirm || '') !== user.username) throw httpError(400, 'Confirmation incorrecte : retape le pseudo exact du compte.');
  await progressService.deleteAuthUser(id);
  void activityService.purgeUser(id).catch(() => {});
  controlService.log('compte', `Compte « ${user.username} » supprimé définitivement`);
  return { id, deleted: true };
}

// Journal d'activité : la liste des comptes actifs est complétée avec leurs pseudos quand Supabase est configuré.
async function activityOverview(days) {
  const rows = await activityService.overview(days);
  const names = new Map(((await progressService.listUsersForAdmin().catch(() => null)) || []).map((u) => [u.id, u]));
  return { accounts: rows.map((r) => ({ ...r, username: names.get(r.userId)?.username || null, email: names.get(r.userId)?.email || null })) };
}

async function activityJournal(id, days) {
  if (!UUID.test(String(id))) throw httpError(400, 'Identifiant de compte invalide.');
  const user = ((await progressService.listUsersForAdmin().catch(() => null)) || []).find((u) => u.id === id);
  return { account: { id, username: user?.username || null, email: user?.email || null }, ...(await activityService.journal(id, days)) };
}

const BULK = {
  suspend: (id, p) => suspend(id, p.days, { quiet: true, reason: p.reason }),
  warn: (id, p) => warn(id, p.reason, { quiet: true }),
  unsuspend: (id) => suspend(id, 0, { quiet: true }),
  xp: (id, p) => grantXp(id, p.amount, { quiet: true }),
  notify: (id, p) => notifyUser(id, p, { quiet: true }),
};

// Actions groupées (50 comptes maximum) : chaque compte est traité à part, les échecs sont rapportés sans tout annuler.
async function bulk(ids, action, params = {}) {
  if (!Array.isArray(ids) || !ids.length) throw httpError(400, 'Sélectionne au moins un compte.');
  const unique = [...new Set(ids.map(String))];
  if (unique.length > 50) throw httpError(400, 'Maximum 50 comptes par action groupée.');
  if (!(action in BULK)) throw httpError(400, 'Action groupée inconnue.');
  if (unique.some((id) => !UUID.test(id))) throw httpError(400, 'Identifiant de compte invalide.');
  if (action === 'xp') grantXpAmount(params.amount);
  if (action === 'suspend' || action === 'warn') cleanReason(params.reason);
  if (action === 'notify') cleanMessage(params);
  const failed = [];
  let done = 0;
  for (const id of unique) {
    try {
      await BULK[action](id, params);
      done += 1;
    } catch (error) {
      failed.push({ id, error: error.message });
    }
  }
  const label = { suspend: 'suspension', warn: 'avertissement', unsuspend: 'réactivation', xp: 'octroi d’XP', notify: 'message' }[action];
  controlService.log('compte', `Action groupée (${label}) : ${done}/${unique.length} compte(s) traité(s)${failed.length ? `, ${failed.length} échec(s)` : ''}`);
  return { requested: unique.length, done, failed };
}

function grantXpAmount(amount) {
  const value = Number(amount);
  if (!Number.isInteger(value) || value < 1 || value > 10000) throw httpError(400, 'Montant d’XP invalide (entier de 1 à 10 000).');
}

// Une cellule qui commencerait par = + - @ serait interprétée comme une formule par Excel : on la neutralise.
function csvCell(value) {
  let text = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

async function exportCsv() {
  const users = await allUsers();
  const head = ['id', 'pseudo', 'email', 'programme', 'annee', 'xp', 'niveau', 'serie', 'inscrit_le', 'statut', 'avertissements'];
  const rows = users.map((u) => [u.id, u.username, u.email, u.programme, u.annee, u.xp, u.level, u.streak, u.createdAt, { active: 'actif', suspended: 'suspendu', banned: 'banni' }[statusOf(u)], dossier(u).warnings.length]);
  controlService.log('compte', `Export CSV de ${users.length} compte(s)`);
  return `\ufeff${[head, ...rows].map((r) => r.map(csvCell).join(',')).join('\n')}\n`;
}

module.exports = { activityOverview, activityJournal, listUsers, queryUsers, getUser, suspend, ban, warn, clearWarnings, grantXp, updateProfile, resetProgress, sendPasswordReset, notifyUser, deleteUser, bulk, exportCsv, csvCell, UUID };
