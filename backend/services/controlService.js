const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Contrôles d'exploitation modifiables à chaud par l'administrateur (Centre de contrôle).
// Persistance « au mieux » dans un fichier JSON : sur un hébergeur à disque éphémère (Render gratuit),
// l'état revient aux valeurs par défaut au redémarrage, ce qui est le comportement sûr.
const FILE = process.env.CONTROLS_FILE || path.resolve(__dirname, '../.controls.json');
const DEFAULTS = Object.freeze({ maintenance: false, readOnly: false, signupsOpen: true, banner: '', xpMultiplier: 1, xpBoostUntil: null, leaderboardFrozen: false, urgentMessage: null });
const BOOLEANS = ['maintenance', 'readOnly', 'signupsOpen', 'leaderboardFrozen'];
const SETTABLE = [...BOOLEANS, 'banner', 'xpMultiplier', 'xpBoostMinutes', 'urgentMessage'];
const MAX_AUDIT = 200;

let state = { ...DEFAULTS };
let audit = [];
let frozenLeaderboard = null; // Tableau complet de tous les scores capturés à l'instant du gel
let frozenBattle = null; // État Battle capturé à l'instant du gel
const snapshots = new Map();
const FREEZE_KV_KEY = 'leaderboard-freeze';

function validUrgentMessage(value) {
  return value && typeof value === 'object' && typeof value.id === 'string' && typeof value.text === 'string' && typeof value.createdAt === 'string' ? value : null;
}

function load() {
  try {
    if (!fs.existsSync(FILE)) return;
    const raw = JSON.parse(fs.readFileSync(FILE, 'utf8'));
    state = {
      ...DEFAULTS,
      ...pick(raw.controls),
      xpBoostUntil: typeof raw.controls?.xpBoostUntil === 'string' ? raw.controls.xpBoostUntil : null,
      urgentMessage: validUrgentMessage(raw.controls?.urgentMessage),
    };
    audit = Array.isArray(raw.audit) ? raw.audit.slice(0, MAX_AUDIT) : [];
    frozenLeaderboard = state.leaderboardFrozen && Array.isArray(raw.frozenLeaderboard) ? raw.frozenLeaderboard : null;
    frozenBattle = state.leaderboardFrozen && raw.frozenBattle && typeof raw.frozenBattle === 'object' ? raw.frozenBattle : null;
  } catch {
    /* fichier absent ou corrompu : valeurs par défaut */
  }
}

function persist() {
  try {
    fs.writeFileSync(FILE, JSON.stringify({ controls: state, audit, frozenLeaderboard, frozenBattle }), 'utf8');
  } catch {
    /* disque en lecture seule : l'état reste en mémoire */
  }
}

function pick(input) {
  const out = {};
  if (!input || typeof input !== 'object') return out;
  for (const key of BOOLEANS) if (typeof input[key] === 'boolean') out[key] = input[key];
  if (typeof input.banner === 'string') out.banner = input.banner.trim().slice(0, 200);
  if (typeof input.xpMultiplier === 'number' && Number.isFinite(input.xpMultiplier)) {
    out.xpMultiplier = Math.round(Math.min(5, Math.max(1, input.xpMultiplier)) * 10) / 10;
  }
  // urgentMessage : une chaîne (nouveau texte à diffuser) ou null (retrait) ; l'objet {id, text, createdAt} est construit dans update().
  if (typeof input.urgentMessage === 'string') out.urgentMessage = input.urgentMessage.trim().slice(0, 400);
  else if (input.urgentMessage === null) out.urgentMessage = null;
  return out;
}

function log(action, detail) {
  audit.unshift({ at: new Date().toISOString(), action, detail });
  if (audit.length > MAX_AUDIT) audit.length = MAX_AUDIT;
  persist();
}

// Un multiplicateur d'XP est toujours temporaire : on le retire dès que son échéance est passée.
function expireBoost() {
  if (state.xpMultiplier > 1 && !(state.xpBoostUntil && Date.parse(state.xpBoostUntil) > Date.now())) {
    state.xpMultiplier = 1;
    state.xpBoostUntil = null;
    log('controle', 'Multiplicateur d’XP expiré');
  }
}

function effectiveXpMultiplier() {
  expireBoost();
  return state.xpMultiplier;
}

function get() {
  expireBoost();
  return { ...state };
}

function getAudit(limit = 50) {
  return audit.slice(0, Math.max(1, Math.min(limit, MAX_AUDIT)));
}

// Ce que le public (et l'application) a le droit de savoir : jamais de détail d'administration.
function publicStatus() {
  expireBoost();
  return {
    maintenance: state.maintenance,
    readOnly: state.readOnly,
    signupsOpen: state.signupsOpen,
    banner: state.banner,
    xpBoost: state.xpMultiplier > 1 ? { multiplier: state.xpMultiplier, until: state.xpBoostUntil } : null,
    urgentMessage: state.urgentMessage,
  };
}

function update(patch) {
  const clean = pick(patch);
  const unknown = Object.keys(patch || {}).filter((k) => !SETTABLE.includes(k));
  if (unknown.length || !Object.keys(clean).length) {
    const error = new Error(unknown.length ? `Contrôle inconnu : ${unknown.join(', ')}` : 'Aucune modification valide.');
    error.status = 400;
    throw error;
  }
  for (const [key, value] of Object.entries(clean)) {
    if (state[key] === value) continue;
    if (key === 'xpMultiplier') {
      const minutes = Math.round(Math.min(1440, Math.max(15, Number(patch.xpBoostMinutes) || 120)));
      state.xpMultiplier = value;
      state.xpBoostUntil = value > 1 ? new Date(Date.now() + minutes * 60_000).toISOString() : null;
      log('controle', value > 1 ? `Multiplicateur d’XP ×${value} pendant ${minutes} min` : 'Multiplicateur d’XP retiré');
      continue;
    }
    if (key === 'urgentMessage') {
      const text = typeof value === 'string' ? value.trim() : '';
      state.urgentMessage = text ? { id: crypto.randomUUID(), text, createdAt: new Date().toISOString() } : null;
      log('controle', text ? `Message urgent diffusé : « ${text} »` : 'Message urgent retiré');
      continue;
    }
    if (key === 'leaderboardFrozen') {
      snapshots.clear();
      if (!value) {
        frozenLeaderboard = null;
        frozenBattle = null;
        void Promise.resolve().then(() => require('./kvStore').set(FREEZE_KV_KEY, null)).catch(() => {});
      }
    }
    log('controle', key === 'banner' ? (value ? `Bannière publiée : « ${value} »` : 'Bannière retirée') : key === 'leaderboardFrozen' ? `Classement ${value ? 'gelé' : 'dégelé'}` : `${key} : ${value ? 'activé' : 'désactivé'}`);
    state[key] = value;
  }
  persist();
  return get();
}

// Capture immédiate en mémoire (et dans kvStore) de TOUS les scores à l'instant où le gel est activé.
async function freezeLeaderboard({ leaderboard, battle } = {}) {
  frozenLeaderboard = Array.isArray(leaderboard) ? leaderboard.map((row) => ({ ...row })) : [];
  frozenBattle = battle && typeof battle === 'object' ? JSON.parse(JSON.stringify(battle)) : null;
  snapshots.clear();
  persist();
  try {
    await require('./kvStore').set(FREEZE_KV_KEY, {
      capturedAt: new Date().toISOString(),
      leaderboard: frozenLeaderboard,
      battle: frozenBattle,
    });
  } catch {
    /* kvStore optionnel */
  }
  return { count: frozenLeaderboard.length };
}

async function ensureFrozenLoaded() {
  if (!state.leaderboardFrozen) return false;
  if (frozenLeaderboard !== null) return true;
  try {
    const saved = await require('./kvStore').get(FREEZE_KV_KEY);
    if (saved && Array.isArray(saved.leaderboard)) {
      frozenLeaderboard = saved.leaderboard;
      frozenBattle = saved.battle && typeof saved.battle === 'object' ? saved.battle : null;
      return true;
    }
  } catch {
    /* ignore */
  }
  return false;
}

async function getFrozenLeaderboard({ limit = 50, classe, annee, parseClasse } = {}) {
  if (!state.leaderboardFrozen) return null;
  if (!(await ensureFrozenLoaded())) return null;
  const safeLimit = Math.min(1000, Math.max(1, Number.parseInt(limit, 10) || 50));
  const wanted = typeof parseClasse === 'function' ? parseClasse(classe, annee) : null;
  return frozenLeaderboard
    .filter((row) => !wanted || (row.programme === wanted.programme && row.annee === wanted.annee))
    .slice(0, safeLimit);
}

async function getFrozenBattle() {
  if (!state.leaderboardFrozen) return null;
  if (!(await ensureFrozenLoaded())) return null;
  return frozenBattle;
}

// Classement gelé : si une capture immédiate existe, elle est servie en priorité ; sinon la première lecture est conservée.
async function leaderboardSnapshot(key, loader) {
  if (!state.leaderboardFrozen) return loader();
  if (snapshots.has(key)) return snapshots.get(key);
  const value = await loader();
  if (snapshots.size >= 50) snapshots.clear();
  snapshots.set(key, value);
  return value;
}

// Chemins relatifs à /api qui restent toujours ouverts (supervision, état public, administration, tâches planifiées).
const ALWAYS_OPEN = /^\/(health|status|admin|cron)(\/|$)/;
const SESSION_PATHS = /^\/(auth\/(signin|refresh|signout)|me\/warnings\/ack|me\/activity|analytics\/hit)$/;

function gate(req, res, next) {
  if (ALWAYS_OPEN.test(req.path)) return next();
  if (state.maintenance) {
    return res.status(503).set('Retry-After', '300').json({ error: 'Akademia est en maintenance. Revenez dans quelques minutes.', maintenance: true });
  }
  const isWrite = !['GET', 'HEAD', 'OPTIONS'].includes(req.method);
  if (state.readOnly && isWrite && !SESSION_PATHS.test(req.path)) {
    return res.status(503).json({ error: 'Akademia est temporairement en lecture seule.', readOnly: true });
  }
  if (!state.signupsOpen && req.method === 'POST' && req.path === '/auth/signup') {
    return res.status(403).json({ error: 'Les inscriptions sont momentanément fermées.' });
  }
  return next();
}

load();

module.exports = { get, getAudit, publicStatus, update, log, gate, effectiveXpMultiplier, freezeLeaderboard, getFrozenLeaderboard, getFrozenBattle, leaderboardSnapshot, DEFAULTS };
