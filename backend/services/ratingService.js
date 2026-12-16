const kv = require('./kvStore');

// Notes en étoiles (1 à 5) laissées par les élèves à la fin d'un chapitre, d'une formation ou d'une quête.
// Stockées par module dans le stockage clé/valeur du serveur (Supabase admin_kv en production), une clé
// « rating:<moduleId> » par module, pour garder chaque blob de taille raisonnable.
// Forme d'un blob : { "<type>:<itemId>": { sum: number, count: number, byUser: { [userId]: 1..5 } } }
const KEY_PREFIX = 'rating:';
const TYPES = ['chapter', 'formation', 'quest'];

const cache = new Map(); // moduleId -> blob (évite une relecture à chaque notation/lecture dans le même process)

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function safeId(value, label) {
  if (typeof value !== 'string' || !/^[a-z0-9][a-z0-9-]{0,79}$/i.test(value)) {
    throw httpError(400, `${label} invalide`);
  }
  return value;
}

async function load(moduleId) {
  if (cache.has(moduleId)) return cache.get(moduleId);
  const saved = await kv.get(`${KEY_PREFIX}${moduleId}`);
  const blob = saved && typeof saved === 'object' ? saved : {};
  cache.set(moduleId, blob);
  return blob;
}

async function save(moduleId, blob) {
  cache.set(moduleId, blob);
  await kv.set(`${KEY_PREFIX}${moduleId}`, blob);
}

/**
 * Enregistre (ou met à jour) la note d'un élève pour un contenu donné.
 * Une seule note par élève et par contenu : une nouvelle note remplace la précédente.
 */
async function rate(userId, { moduleId, type, itemId, stars }) {
  if (!userId) throw httpError(401, 'Authentification requise');
  moduleId = safeId(moduleId, 'Module');
  itemId = safeId(itemId, 'Contenu');
  if (!TYPES.includes(type)) throw httpError(400, 'Type de contenu invalide');
  const n = Number(stars);
  if (!Number.isInteger(n) || n < 1 || n > 5) throw httpError(400, 'La note doit être un entier entre 1 et 5');

  const blob = await load(moduleId);
  const key = `${type}:${itemId}`;
  const entry = blob[key] && typeof blob[key] === 'object' ? blob[key] : { sum: 0, count: 0, byUser: {} };
  const previous = entry.byUser[userId];
  if (typeof previous === 'number') {
    entry.sum += n - previous;
  } else {
    entry.sum += n;
    entry.count += 1;
  }
  entry.byUser[userId] = n;
  blob[key] = entry;
  await save(moduleId, blob);

  return { average: Math.round((entry.sum / entry.count) * 10) / 10, count: entry.count, mine: n };
}

/**
 * Résumé des notes d'un module : moyenne et nombre de votes par contenu, plus la note de l'élève
 * courant le cas échéant (utile pour afficher ses propres étoiles déjà cochées).
 */
async function summary(moduleId, userId) {
  moduleId = safeId(moduleId, 'Module');
  const blob = await load(moduleId);
  const out = {};
  for (const [key, entry] of Object.entries(blob)) {
    if (!entry || typeof entry !== 'object' || !entry.count) continue;
    out[key] = {
      average: Math.round((entry.sum / entry.count) * 10) / 10,
      count: entry.count,
      mine: userId && typeof entry.byUser?.[userId] === 'number' ? entry.byUser[userId] : null,
    };
  }
  return out;
}

// Réservé aux tests : repart d'un cache vide (le kvStore a son propre `_clear`).
function _clearCache() {
  cache.clear();
}

module.exports = { rate, summary, _clearCache, TYPES };
