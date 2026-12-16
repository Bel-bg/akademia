const crypto = require('crypto');
const kv = require('./kvStore');

// Boîte à idées : propositions d'amélioration envoyées par les élèves (et les visiteurs) depuis le bandeau « Équipe Akademia ».
// Stockées dans le stockage clé/valeur du serveur (Supabase admin_kv en production), lues depuis le Centre de contrôle.
const KEY = 'feedback';
const SETTINGS_KEY = 'feedback-settings';
const CATEGORIES = ['idee', 'amelioration', 'souci', 'autre'];
const STATUSES = ['new', 'read', 'planned', 'done', 'archived'];
const MAX_ITEMS = 1000;
const MIN_MESSAGE = 10;
const MAX_MESSAGE = 1000;

let items = null;
let settings = null;

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

async function load() {
  if (items) return items;
  const saved = await kv.get(KEY);
  items = Array.isArray(saved) ? saved : [];
  return items;
}

async function loadSettings() {
  if (settings) return settings;
  const saved = await kv.get(SETTINGS_KEY);
  settings = { enabled: typeof saved?.enabled === 'boolean' ? saved.enabled : true };
  return settings;
}

async function save() {
  await kv.set(KEY, items);
}

// Texte brut : espaces superflus retirés, caractères de contrôle supprimés (l'affichage échappe de toute façon le HTML).
const tidy = (value, max) =>
  (typeof value === 'string' ? value : '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, max);

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function cleanPath(value) {
  const path = typeof value === 'string' ? value.split(/[?#]/)[0] : '';
  return /^\/[\w\-/.%]{0,120}$/.test(path) ? path : null;
}

async function isEnabled() {
  return (await loadSettings()).enabled;
}

async function setEnabled(enabled) {
  if (typeof enabled !== 'boolean') throw httpError(400, 'Valeur invalide.');
  const current = await loadSettings();
  current.enabled = enabled;
  await kv.set(SETTINGS_KEY, current);
  return { enabled: current.enabled };
}

// Réception d'une proposition. `user` est renseigné quand l'élève est connecté ; `honeypot` piège les robots (champ caché).
async function submit(input = {}, { user = null } = {}) {
  if (!(await isEnabled())) throw httpError(403, 'La boîte à idées est fermée pour le moment.');
  if (typeof input.website === 'string' && input.website.trim()) return { id: null, received: true };
  const message = tidy(input.message, MAX_MESSAGE);
  if (message.length < MIN_MESSAGE) throw httpError(400, `Dites-nous-en un peu plus (au moins ${MIN_MESSAGE} caractères).`);
  const category = CATEGORIES.includes(input.category) ? input.category : 'idee';
  const contact = tidy(input.contact, 120);
  if (contact && !EMAIL.test(contact)) throw httpError(400, 'Cette adresse e-mail ne semble pas valide.');
  const all = await load();
  const author = user?.id ? String(user.id) : null;
  const recent = Date.now() - 10 * 60_000;
  if (all.some((i) => i.message === message && Date.parse(i.createdAt) > recent && (i.user?.id || null) === author)) {
    return { id: null, received: true };
  }
  const item = {
    id: crypto.randomUUID(),
    message,
    category,
    status: 'new',
    user: user?.id ? { id: String(user.id), username: tidy(user.username, 60) || 'Étudiant' } : null,
    contact: contact || null,
    path: cleanPath(input.path),
    note: '',
    repliedAt: null,
    voters: [],
    createdAt: new Date().toISOString(),
  };
  all.unshift(item);
  if (all.length > MAX_ITEMS) {
    // On libère de la place en retirant d'abord les plus anciennes propositions déjà traitées ou archivées, sinon les plus anciennes tout court.
    const index = [...all].reverse().findIndex((i) => i.status === 'archived' || i.status === 'done');
    all.splice(index >= 0 ? all.length - 1 - index : all.length - 1, 1);
  }
  await save();
  return { id: item.id, received: true };
}

const norm = (value) => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function counts(all) {
  const out = { all: all.length, new: 0, read: 0, planned: 0, done: 0, archived: 0 };
  for (const i of all) out[i.status] = (out[i.status] || 0) + 1;
  return out;
}

// Liste d'administration : filtre par statut / catégorie / recherche, pagination de 20.
async function list({ status, category, q, page } = {}) {
  const all = await load();
  const pageSize = 20;
  const term = norm(q).trim();
  const filtered = all.filter((i) =>
    (!status || status === 'all' || (status === 'open' ? i.status === 'new' || i.status === 'read' || i.status === 'planned' : i.status === status)) &&
    (!category || category === 'all' || i.category === category) &&
    (!term || norm(`${i.message} ${i.user?.username || ''} ${i.contact || ''}`).includes(term)),
  );
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(pages, Math.max(1, Number.parseInt(page, 10) || 1));
  return {
    items: filtered.slice((current - 1) * pageSize, current * pageSize),
    total: filtered.length,
    page: current,
    pages,
    counts: counts(all),
    settings: { enabled: await isEnabled() },
  };
}

async function summary() {
  const all = await load();
  return { counts: counts(all), enabled: await isEnabled() };
}

async function update(id, patch = {}) {
  const all = await load();
  const item = all.find((i) => i.id === id);
  if (!item) throw httpError(404, 'Proposition introuvable.');
  if (patch.status !== undefined) {
    if (!STATUSES.includes(patch.status)) throw httpError(400, 'Statut inconnu.');
    item.status = patch.status;
  }
  if (patch.note !== undefined) item.note = tidy(patch.note, 500);
  await save();
  return item;
}

async function remove(id) {
  const all = await load();
  const index = all.findIndex((i) => i.id === id);
  if (index < 0) throw httpError(404, 'Proposition introuvable.');
  const [gone] = all.splice(index, 1);
  await save();
  return { id, username: gone.user?.username || null };
}

async function find(id) {
  return (await load()).find((i) => i.id === id) || null;
}

// Propositions visibles de tous (idées et améliorations seulement : un souci ou un message privé restent
// réservés au Centre de contrôle), triées par popularité puis par date, pour éviter les doublons et montrer
// que les idées des élèves comptent. `userId` sert uniquement à savoir si l'appelant a déjà voté.
const PUBLIC_CATEGORIES = ['idee', 'amelioration'];

function toPublic(item, userId) {
  const voters = Array.isArray(item.voters) ? item.voters : [];
  return {
    id: item.id,
    message: item.message,
    category: item.category,
    status: item.status === 'archived' ? 'done' : item.status, // une idée archivée publique ne devrait pas arriver ici, par sécurité on la montre comme "réalisée" plutôt que de révéler un statut interne
    username: item.user?.username || 'Un·e élève',
    votes: voters.length,
    mine: userId ? voters.includes(String(userId)) : false,
    createdAt: item.createdAt,
  };
}

async function listPublic({ userId, limit = 60 } = {}) {
  const all = await load();
  const visible = all.filter((i) => PUBLIC_CATEGORIES.includes(i.category) && i.status !== 'archived');
  visible.sort((a, b) => {
    const diff = (b.voters?.length || 0) - (a.voters?.length || 0);
    return diff !== 0 ? diff : Date.parse(b.createdAt) - Date.parse(a.createdAt);
  });
  return visible.slice(0, Math.min(Math.max(Number(limit) || 60, 1), 200)).map((i) => toPublic(i, userId));
}

// Bascule le vote d'un élève sur une proposition (« Moi aussi »), une seule voix par personne.
async function vote(id, userId) {
  if (!userId) throw httpError(401, 'Authentification requise');
  const item = await find(id);
  if (!item || !PUBLIC_CATEGORIES.includes(item.category) || item.status === 'archived') {
    throw httpError(404, 'Proposition introuvable.');
  }
  if (!Array.isArray(item.voters)) item.voters = [];
  const uid = String(userId);
  const index = item.voters.indexOf(uid);
  if (index >= 0) item.voters.splice(index, 1);
  else item.voters.push(uid);
  await save();
  return { votes: item.voters.length, mine: index < 0 };
}

async function markReplied(id) {
  const item = await find(id);
  if (!item) throw httpError(404, 'Proposition introuvable.');
  item.repliedAt = new Date().toISOString();
  if (item.status === 'new') item.status = 'read';
  await save();
  return item;
}

module.exports = {
  CATEGORIES, STATUSES, MIN_MESSAGE, MAX_MESSAGE,
  isEnabled, setEnabled, submit, list, summary, update, remove, find, markReplied, listPublic, vote,
  _reset: () => { items = null; settings = null; kv._clear(); },
};
