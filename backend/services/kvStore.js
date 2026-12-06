const fs = require('fs');
const path = require('path');
const progressService = require('./progressService');

// Stockage clé/valeur du serveur (audience, campagnes partenaires).
// Supabase (table admin_kv, voir migration-admin-kv.sql) quand il est configuré ; sinon un fichier JSON local (développement).
// Si la table n'existe pas encore, on continue en mémoire : rien ne casse, mais rien n'est conservé au redémarrage.
const FILE = process.env.ADMIN_KV_FILE || path.resolve(__dirname, '../data/admin-kv.json');
const memory = new Map();
let warned = false;
let remoteBroken = false;

const remote = () => Boolean(progressService.getSupabaseConfig()?.serviceRoleKey) && !remoteBroken;

function warn(error) {
  remoteBroken = true;
  if (!warned) {
    warned = true;
    console.warn(`[kvStore] Supabase indisponible (${error.message}) : exécute migration-admin-kv.sql. Données conservées en mémoire seulement.`);
  }
}

function readFile() {
  try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { return {}; }
}

async function get(key) {
  if (memory.has(key)) return memory.get(key);
  let value = null;
  if (remote()) {
    try {
      const rows = await progressService.supabaseRequest(`/rest/v1/admin_kv?key=eq.${encodeURIComponent(key)}&select=value`, null);
      value = rows?.[0]?.value ?? null;
    } catch (error) { warn(error); }
  } else if (!progressService.getSupabaseConfig()) {
    value = readFile()[key] ?? null;
  }
  if (value !== null) memory.set(key, value);
  return value;
}

async function set(key, value) {
  memory.set(key, value);
  if (remote()) {
    try {
      await progressService.supabaseRequest('/rest/v1/admin_kv?on_conflict=key', null, {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify({ key, value, updated_at: new Date().toISOString() }),
      });
      return true;
    } catch (error) { warn(error); return false; }
  }
  if (!progressService.getSupabaseConfig()) {
    try {
      fs.mkdirSync(path.dirname(FILE), { recursive: true });
      fs.writeFileSync(FILE, JSON.stringify({ ...readFile(), [key]: value }), 'utf8');
      return true;
    } catch { return false; }
  }
  return false;
}

// Renvoie { persistent } : vrai si ce qu'on écrit survivra à un redémarrage.
function status() {
  return { persistent: remote() || !progressService.getSupabaseConfig(), backend: remote() ? 'supabase' : progressService.getSupabaseConfig() ? 'mémoire (table admin_kv absente)' : 'fichier local' };
}

// Réservé aux tests : repart d'un stockage vide.
function _clear() {
  memory.clear();
  try { fs.rmSync(FILE, { force: true }); } catch { /* ignore */ }
}

module.exports = { get, set, status, _clear };
