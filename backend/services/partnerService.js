const crypto = require('crypto');
const kv = require('./kvStore');

// Emplacements « Partenaire » (sponsoring direct) : campagnes gérées depuis le Centre de contrôle,
// jamais affichées pendant un quiz, un examen ou des flashcards.
const PLACEMENTS = ['accueil', 'resultats', 'public'];
const KEY = 'partners';
const BOT = /bot|crawl|spider|slurp|preview|headless/i;

let campaigns = null;
let dirty = false;

async function load() {
  if (campaigns) return campaigns;
  const saved = await kv.get(KEY);
  campaigns = Array.isArray(saved) ? saved : [];
  return campaigns;
}

async function save() {
  dirty = false;
  await kv.set(KEY, campaigns);
}

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function httpsUrl(value, label, required) {
  if (value === undefined || value === null || value === '') {
    if (required) throw httpError(400, `${label} requis.`);
    return null;
  }
  let url;
  try { url = new URL(String(value)); } catch { throw httpError(400, `${label} invalide.`); }
  if (url.protocol !== 'https:' || String(value).length > 500) throw httpError(400, `${label} : une adresse https:// est requise.`);
  return url.toString();
}

function date(value, label) {
  if (value === undefined || value === null || value === '') return null;
  const time = Date.parse(value);
  if (!Number.isFinite(time)) throw httpError(400, `${label} invalide.`);
  return new Date(time).toISOString();
}

function clean(input, base = {}) {
  const text = (value, label, max, required) => {
    const v = value === undefined ? base[label] : typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
    if (required && !v) throw httpError(400, `${label === 'name' ? 'Nom' : label === 'title' ? 'Titre' : 'Texte'} requis.`);
    return (v || '').slice(0, max);
  };
  const out = {
    name: text(input.name, 'name', 60, true),
    title: text(input.title, 'title', 60, true),
    text: text(input.text, 'text', 140, true),
    linkUrl: httpsUrl(input.linkUrl !== undefined ? input.linkUrl : base.linkUrl, 'Lien', true),
    imageUrl: httpsUrl(input.imageUrl !== undefined ? input.imageUrl : base.imageUrl, 'Image', false),
    placement: input.placement !== undefined ? input.placement : base.placement || 'accueil',
    startsAt: input.startsAt !== undefined ? date(input.startsAt, 'Début') : base.startsAt || null,
    endsAt: input.endsAt !== undefined ? date(input.endsAt, 'Fin') : base.endsAt || null,
    active: input.active !== undefined ? Boolean(input.active) : base.active ?? true,
    weight: input.weight !== undefined ? Math.round(Number(input.weight)) : base.weight || 1,
  };
  if (!PLACEMENTS.includes(out.placement)) throw httpError(400, 'Emplacement inconnu.');
  if (!Number.isFinite(out.weight) || out.weight < 1 || out.weight > 10) throw httpError(400, 'Poids invalide (1 à 10).');
  if (out.startsAt && out.endsAt && out.endsAt < out.startsAt) throw httpError(400, 'La fin doit être après le début.');
  return out;
}

const isLive = (c, now = Date.now()) => c.active && (!c.startsAt || Date.parse(c.startsAt) <= now) && (!c.endsAt || Date.parse(c.endsAt) >= now);

async function list() {
  return (await load()).map((c) => ({ ...c, live: isLive(c), ctr: c.impressions ? Math.round((c.clicks / c.impressions) * 1000) / 10 : 0 }));
}

async function create(input) {
  const all = await load();
  if (all.length >= 50) throw httpError(400, 'Maximum 50 campagnes.');
  const campaign = { id: crypto.randomUUID(), ...clean(input), impressions: 0, clicks: 0, createdAt: new Date().toISOString() };
  all.push(campaign);
  await save();
  return campaign;
}

async function update(id, input) {
  const all = await load();
  const index = all.findIndex((c) => c.id === id);
  if (index < 0) throw httpError(404, 'Campagne introuvable.');
  all[index] = { ...all[index], ...clean(input, all[index]) };
  await save();
  return all[index];
}

async function remove(id) {
  const all = await load();
  const index = all.findIndex((c) => c.id === id);
  if (index < 0) throw httpError(404, 'Campagne introuvable.');
  const [gone] = all.splice(index, 1);
  await save();
  return { id, name: gone.name };
}

// Tirage pondéré parmi les campagnes actives de l'emplacement ; l'affichage est compté (hors robots).
async function pick(placement, { ua = '', random = Math.random } = {}) {
  if (!PLACEMENTS.includes(placement)) return null;
  const live = (await load()).filter((c) => c.placement === placement && isLive(c));
  if (!live.length) return null;
  let roll = random() * live.reduce((sum, c) => sum + c.weight, 0);
  const chosen = live.find((c) => (roll -= c.weight) < 0) || live[live.length - 1];
  if (!BOT.test(ua)) { chosen.impressions += 1; dirty = true; }
  return { id: chosen.id, title: chosen.title, text: chosen.text, imageUrl: chosen.imageUrl };
}

// Clic : on compte puis on renvoie l'adresse choisie par l'administrateur (https uniquement).
async function click(id, { ua = '' } = {}) {
  const campaign = (await load()).find((c) => c.id === id);
  if (!campaign || !isLive(campaign)) return null;
  if (!BOT.test(ua)) { campaign.clicks += 1; dirty = true; }
  return campaign.linkUrl;
}

const timer = setInterval(() => { if (dirty && campaigns) void save().catch(() => {}); }, 60_000);
timer.unref?.();

require('./shutdown').onShutdown(async () => { if (dirty && campaigns) await save(); });

module.exports = { list, create, update, remove, pick, click, flush: async () => { if (dirty && campaigns) await save(); }, PLACEMENTS, _reset: () => { campaigns = null; dirty = false; kv._clear(); } };
