const kv = require('./kvStore');
const { cleanPath } = require('./analyticsService');

// Journal d'activité des comptes connectés : pages consultées et temps actif passé sur chacune.
// Données minimales : identifiant du compte, chemin de la page, durée, heure. Ni IP, ni navigateur.
// Visible uniquement par l'administration, conservé 90 jours, supprimé avec le compte.
const KEEP_DAYS = 90;
const MAX_SECONDS = 1800; // plafond par visite : au-delà, l'élève est sans doute parti sans fermer l'onglet
const MIN_SECONDS = 2;
const MAX_ENTRIES_PER_DAY = 500;
const MAX_BATCH = 50;

const entriesKey = (day, userId) => `act:${day}:${userId}`;
const indexKey = (day) => `actidx:${day}`;
const dayOf = (date) => new Date(date).toISOString().slice(0, 10);

const buffers = new Map(); // key -> { value, dirty, ready: Promise }
let lastPrune = '';

function slot(key, empty) {
  let b = buffers.get(key);
  if (!b) {
    b = { value: empty(), dirty: false };
    b.ready = kv.get(key).then((saved) => { if (saved) b.value = saved; });
    buffers.set(key, b);
  }
  return b;
}

function cleanVisit(raw, now = Date.now()) {
  const path = cleanPath(raw?.path);
  const seconds = Math.round(Number(raw?.seconds));
  if (!path || path.startsWith('/centre') || path.startsWith('/api') || !Number.isFinite(seconds) || seconds < MIN_SECONDS) return null;
  const at = Date.parse(raw?.at);
  // L'heure vient du navigateur : on ne l'accepte que si elle est plausible (moins de 24 h dans le passé, pas dans le futur).
  const when = Number.isFinite(at) && at <= now + 60_000 && at >= now - 86_400_000 ? at : now - seconds * 1000;
  return { p: path, s: Math.min(seconds, MAX_SECONDS), t: new Date(when).toISOString() };
}

async function record(userId, visits, now = Date.now()) {
  if (!userId || !Array.isArray(visits)) return 0;
  let accepted = 0;
  for (const raw of visits.slice(0, MAX_BATCH)) {
    const visit = cleanVisit(raw, now);
    if (!visit) continue;
    const day = dayOf(visit.t);
    const list = slot(entriesKey(day, userId), () => []);
    const index = slot(indexKey(day), () => ({}));
    await Promise.all([list.ready, index.ready]);
    if (list.value.length >= MAX_ENTRIES_PER_DAY) continue;
    list.value.push(visit);
    const row = index.value[userId] || { s: 0, v: 0, last: visit.t };
    row.s += visit.s;
    row.v += 1;
    if (visit.t > row.last) row.last = visit.t;
    index.value[userId] = row;
    list.dirty = true;
    index.dirty = true;
    accepted += 1;
  }
  return accepted;
}

async function flush() {
  for (const [key, b] of buffers) {
    if (!b.dirty) continue;
    b.dirty = false;
    await kv.set(key, b.value);
  }
  const today = dayOf(Date.now());
  if (lastPrune !== today) {
    lastPrune = today;
    await kv.prune(['act:', 'actidx:'], KEEP_DAYS).catch(() => {});
    for (const key of [...buffers.keys()]) if (key.split(':')[1] < dayOf(Date.now() - KEEP_DAYS * 86_400_000)) buffers.delete(key);
  }
}

const daysBack = (n) => Array.from({ length: n }, (_, i) => dayOf(Date.now() - i * 86_400_000));
const read = async (key, empty) => { const b = slot(key, empty); await b.ready; return b.value; };

// Comptes actifs sur la période : visites, temps actif total, dernière activité.
async function overview(days = 7) {
  const n = Math.max(1, Math.min(Number(days) || 7, KEEP_DAYS));
  const users = new Map();
  for (const day of daysBack(n)) {
    const index = await read(indexKey(day), () => ({}));
    for (const [userId, row] of Object.entries(index)) {
      const u = users.get(userId) || { userId, seconds: 0, visits: 0, days: 0, last: row.last };
      u.seconds += row.s;
      u.visits += row.v;
      u.days += 1;
      if (row.last > u.last) u.last = row.last;
      users.set(userId, u);
    }
  }
  return [...users.values()].sort((a, b) => (a.last < b.last ? 1 : -1)).slice(0, 300);
}

// Journal d'un compte : jour par jour, page par page, dans l'ordre chronologique.
async function journal(userId, days = 14) {
  const n = Math.max(1, Math.min(Number(days) || 14, KEEP_DAYS));
  const result = [];
  const pages = new Map();
  let seconds = 0;
  let visits = 0;
  for (const day of daysBack(n)) {
    const list = await read(entriesKey(day, userId), () => []);
    if (!list.length) continue;
    const entries = [...list].sort((a, b) => (a.t < b.t ? -1 : 1)).map((e) => ({ path: e.p, seconds: e.s, at: e.t }));
    const total = entries.reduce((sum, e) => sum + e.seconds, 0);
    for (const e of entries) pages.set(e.path, (pages.get(e.path) || 0) + e.seconds);
    seconds += total;
    visits += entries.length;
    result.push({ day, seconds: total, visits: entries.length, entries });
  }
  return {
    days: result,
    totals: { seconds, visits, activeDays: result.length },
    topPages: [...pages.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([path, secs]) => ({ path, seconds: secs })),
  };
}

// Suppression du compte : on efface tout son journal (journées et index).
async function purgeUser(userId) {
  let removed = 0;
  for (const day of daysBack(KEEP_DAYS)) {
    const key = entriesKey(day, userId);
    const list = buffers.get(key)?.value ?? (await kv.get(key));
    if (!list || !list.length) continue;
    buffers.delete(key);
    await kv.del(key);
    const index = await read(indexKey(day), () => ({}));
    if (index[userId]) {
      delete index[userId];
      buffers.get(indexKey(day)).dirty = true;
      await kv.set(indexKey(day), index);
    }
    removed += 1;
  }
  return removed;
}

const timer = setInterval(() => void flush().catch(() => {}), 60_000);
timer.unref?.();
require('./shutdown').onShutdown(flush);

module.exports = { record, flush, overview, journal, purgeUser, cleanVisit, MAX_SECONDS, _reset: () => { buffers.clear(); lastPrune = ''; kv._clear(); } };
