const fs = require('fs');
const path = require('path');

// Contrôles d'exploitation modifiables à chaud par l'administrateur (Centre de contrôle).
// Persistance « au mieux » dans un fichier JSON : sur un hébergeur à disque éphémère (Render gratuit),
// l'état revient aux valeurs par défaut au redémarrage, ce qui est le comportement sûr.
const FILE = process.env.CONTROLS_FILE || path.resolve(__dirname, '../.controls.json');
const DEFAULTS = Object.freeze({ maintenance: false, readOnly: false, signupsOpen: true, banner: '' });
const BOOLEANS = ['maintenance', 'readOnly', 'signupsOpen'];
const MAX_AUDIT = 200;

let state = { ...DEFAULTS };
let audit = [];

function load() {
  try {
    if (!fs.existsSync(FILE)) return;
    const raw = JSON.parse(fs.readFileSync(FILE, 'utf8'));
    state = { ...DEFAULTS, ...pick(raw.controls) };
    audit = Array.isArray(raw.audit) ? raw.audit.slice(0, MAX_AUDIT) : [];
  } catch {
    /* fichier absent ou corrompu : valeurs par défaut */
  }
}

function persist() {
  try {
    fs.writeFileSync(FILE, JSON.stringify({ controls: state, audit }), 'utf8');
  } catch {
    /* disque en lecture seule : l'état reste en mémoire */
  }
}

function pick(input) {
  const out = {};
  if (!input || typeof input !== 'object') return out;
  for (const key of BOOLEANS) if (typeof input[key] === 'boolean') out[key] = input[key];
  if (typeof input.banner === 'string') out.banner = input.banner.trim().slice(0, 200);
  return out;
}

function log(action, detail) {
  audit.unshift({ at: new Date().toISOString(), action, detail });
  if (audit.length > MAX_AUDIT) audit.length = MAX_AUDIT;
  persist();
}

function get() {
  return { ...state };
}

function getAudit(limit = 50) {
  return audit.slice(0, Math.max(1, Math.min(limit, MAX_AUDIT)));
}

// Ce que le public (et l'application) a le droit de savoir : jamais de détail d'administration.
function publicStatus() {
  return { maintenance: state.maintenance, readOnly: state.readOnly, signupsOpen: state.signupsOpen, banner: state.banner };
}

function update(patch) {
  const clean = pick(patch);
  const unknown = Object.keys(patch || {}).filter((k) => !(k in DEFAULTS));
  if (unknown.length || !Object.keys(clean).length) {
    const error = new Error(unknown.length ? `Contrôle inconnu : ${unknown.join(', ')}` : 'Aucune modification valide.');
    error.status = 400;
    throw error;
  }
  for (const [key, value] of Object.entries(clean)) {
    if (state[key] === value) continue;
    log('controle', key === 'banner' ? (value ? `Bannière publiée : « ${value} »` : 'Bannière retirée') : `${key} : ${value ? 'activé' : 'désactivé'}`);
    state[key] = value;
  }
  persist();
  return get();
}

// Chemins relatifs à /api qui restent toujours ouverts (supervision, état public, administration, tâches planifiées).
const ALWAYS_OPEN = /^\/(health|status|admin|cron)(\/|$)/;
const SESSION_PATHS = /^\/auth\/(signin|refresh|signout)$/;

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

module.exports = { get, getAudit, publicStatus, update, log, gate, DEFAULTS };
