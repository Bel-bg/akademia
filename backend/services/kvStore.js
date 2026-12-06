const fs = require('fs');
const path = require('path');
const progressService = require('./progressService');

// Stockage clé/valeur du serveur (audience, campagnes partenaires).
// Supabase (table admin_kv, voir migration-admin-kv.sql) quand il est configuré ; sinon un fichier JSON local (développement).
// Si la table n'existe pas encore, on continue en mémoire : rien ne casse, mais rien n'est conservé au redémarrage.
const FILE = process.env.ADMIN_KV_FILE || path.resolve(__dirname, '../data/admin-kv.json');
const memory = new Map();
const RETRY_MS = 30_000;
let brokenUntil = 0;
let lastError = '';
let warned = false;

const configured = () => Boolean(progressService.getSupabaseConfig());
const hasKey = () => Boolean(progressService.getSupabaseConfig()?.serviceRoleKey);
// Supabase est utilisable s'il est configuré avec la clé de service et qu'aucun échec récent n'impose d'attendre.
const remote = () => hasKey() && Date.now() >= brokenUntil;

function fail(error) {
  brokenUntil = Date.now() + RETRY_MS;
  lastError = String(error?.message || error).slice(0, 200);
  if (!warned) {
    warned = true;
    console.warn(`[kvStore] Supabase indisponible (${lastError}) : données conservées en mémoire, nouvel essai dans ${RETRY_MS / 1000} s.`);
  }
}

// Après un échec, dès que Supabase répond de nouveau (table créée, clé ajoutée…), on y réécrit ce qui n'était qu'en mémoire.
async function succeeded() {
  const recovering = Boolean(lastError);
  brokenUntil = 0;
  lastError = '';
  warned = false;
  if (recovering) for (const [key, value] of memory) await set(key, value);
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
      await succeeded();
    } catch (error) { fail(error); }
  } else if (!configured()) {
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
      if (lastError) await succeeded();
      return true;
    } catch (error) { fail(error); return false; }
  }
  if (!configured()) {
    try {
      fs.mkdirSync(path.dirname(FILE), { recursive: true });
      fs.writeFileSync(FILE, JSON.stringify({ ...readFile(), [key]: value }), 'utf8');
      return true;
    } catch { return false; }
  }
  return false;
}

async function del(key) {
  memory.delete(key);
  if (remote()) {
    try {
      await progressService.supabaseRequest(`/rest/v1/admin_kv?key=eq.${encodeURIComponent(key)}`, null, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
      if (lastError) await succeeded();
    } catch (error) { fail(error); }
    return;
  }
  if (!configured()) {
    try {
      const all = readFile();
      delete all[key];
      fs.writeFileSync(FILE, JSON.stringify(all), 'utf8');
    } catch { /* ignore */ }
  }
}

// Supprime les enregistrements dont la clé commence par un des préfixes et qui n'ont pas été modifiés depuis `days` jours.
async function prune(prefixes, days) {
  const cutoff = new Date(Date.now() - days * 86_400_000);
  for (const prefix of prefixes) {
    for (const key of [...memory.keys()]) if (key.startsWith(prefix) && key.split(':')[1] < cutoff.toISOString().slice(0, 10)) memory.delete(key);
    if (remote()) {
      try {
        await progressService.supabaseRequest(`/rest/v1/admin_kv?key=like.${encodeURIComponent(`${prefix}*`)}&updated_at=lt.${encodeURIComponent(cutoff.toISOString())}`, null, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
      } catch (error) { fail(error); }
    } else if (!configured()) {
      try {
        const all = readFile();
        for (const key of Object.keys(all)) if (key.startsWith(prefix) && key.split(':')[1] < cutoff.toISOString().slice(0, 10)) delete all[key];
        fs.writeFileSync(FILE, JSON.stringify(all), 'utf8');
      } catch { /* ignore */ }
    }
  }
}

// Vérifie maintenant (sans attendre le délai de reprise) que la table répond ; sert à diagnostiquer et à récupérer.
async function probe() {
  if (!hasKey()) return;
  try {
    await progressService.supabaseRequest('/rest/v1/admin_kv?select=key&limit=1', null);
    await succeeded();
  } catch (error) { fail(error); }
}

// persistent : ce qu'on écrit survivra-t-il à un redémarrage ? reason : pourquoi non, en clair.
function status() {
  if (!configured()) return { persistent: true, backend: 'fichier local', reason: '' };
  if (!hasKey()) return { persistent: false, backend: 'mémoire', reason: 'la variable SUPABASE_SERVICE_ROLE_KEY est absente du serveur' };
  if (lastError) return { persistent: false, backend: 'mémoire', reason: `la table admin_kv n’a pas répondu (${lastError})` };
  return { persistent: true, backend: 'supabase', reason: '' };
}

// Réservé aux tests : repart d'un stockage vide.
function _clear() {
  memory.clear();
  brokenUntil = 0;
  lastError = '';
  warned = false;
  try { fs.rmSync(FILE, { force: true }); } catch { /* ignore */ }
}

module.exports = { get, set, del, prune, probe, status, _clear };
