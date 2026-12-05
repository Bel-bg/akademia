const progressService = require('./progressService');
const progressionService = require('./progressionService');
const controlService = require('./controlService');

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
  };
}

async function suspend(id, days) {
  if (!UUID.test(String(id))) throw httpError(400, 'Identifiant de compte invalide.');
  const key = String(days);
  if (key !== '0' && !(key in SUSPENSION_HOURS)) throw httpError(400, 'Durée de suspension invalide (1, 7, 30, permanent ou 0).');
  const user = (await allUsers()).find((u) => u.id === id);
  if (!user) throw httpError(404, 'Compte introuvable.');
  await progressService.setUserBan(id, key === '0' ? 0 : SUSPENSION_HOURS[key]);
  controlService.log(
    'compte',
    key === '0'
      ? `Compte « ${user.username} » réactivé`
      : `Compte « ${user.username} » suspendu (${key === 'permanent' ? 'définitivement' : `${key} jour(s)`}) : les sessions déjà ouvertes expirent d’elles-mêmes`,
  );
  return { id, suspended: key !== '0' };
}

// Octroi d'XP : n'ajoute que de l'XP (jamais retirée), le niveau suit ; badges et paliers de personnages à la prochaine action.
async function grantXp(id, amount) {
  if (!UUID.test(String(id))) throw httpError(400, 'Identifiant de compte invalide.');
  const value = Number(amount);
  if (!Number.isInteger(value) || value < 1 || value > 10000) throw httpError(400, 'Montant d’XP invalide (entier de 1 à 10 000).');
  const state = await progressService.loadProgress(null, id);
  if (!state) throw httpError(404, 'Aucune progression pour ce compte.');
  const saved = await progressService.saveProgress(null, id, { ...state, xp: state.xp + value });
  controlService.log('compte', `+${value} XP offerts au compte ${id.slice(0, 8)} (niveau ${progressionService.levelFromXp(saved.xp)})`);
  return { id, xp: saved.xp, level: progressionService.levelFromXp(saved.xp) };
}

module.exports = { listUsers, getUser, suspend, grantXp, UUID };
