const crypto = require('crypto');
const kv = require('./kvStore');

// Audience sans cookie ni donnée personnelle : on compte des pages vues et des visiteurs uniques par jour.
// Un visiteur = empreinte(IP + navigateur + sel aléatoire du jour). Le sel n'est jamais enregistré et change chaque jour :
// impossible de suivre quelqu'un d'un jour à l'autre, ni de retrouver son IP.
const BOT = /bot|crawl|spider|slurp|facebookexternalhit|preview|headless|lighthouse|monitor|uptime/i;
const PATH = /^\/[A-Za-z0-9\-_/.%]*$/;
const MAX_PATHS = 200;
const KEEP_DAYS = 90;

let today = null; // { day, views, base, visitors:Set, paths:{} , salt, dirty }
let loading = null;

const dayOf = (date = new Date()) => date.toISOString().slice(0, 10);

async function ensureToday() {
  const day = dayOf();
  if (today && today.day === day) return today;
  if (today) await flush();
  if (!loading || loading.day !== day) {
    loading = { day, promise: kv.get(`analytics:${day}`).then((saved) => {
      today = { day, views: saved?.views || 0, base: saved?.visitors || 0, visitors: new Set(), paths: saved?.paths || {}, salt: crypto.randomBytes(16).toString('hex'), dirty: false };
      return today;
    }) };
  }
  return loading.promise;
}

function cleanPath(input) {
  if (typeof input !== 'string') return null;
  let p = input.split('?')[0].split('#')[0].trim();
  if (p.length > 120 || !PATH.test(p)) return null;
  if (p.length > 1) p = p.replace(/\/+$/, '');
  return p || '/';
}

async function record({ path: rawPath, ip = '', ua = '' }) {
  const p = cleanPath(rawPath);
  if (!p || !ua || BOT.test(ua) || p.startsWith('/centre') || p.startsWith('/api')) return false;
  const t = await ensureToday();
  t.visitors.add(crypto.createHash('sha256').update(`${t.salt}|${ip}|${ua}`).digest('hex').slice(0, 16));
  t.views += 1;
  const key = p in t.paths || Object.keys(t.paths).length < MAX_PATHS ? p : '(autres)';
  t.paths[key] = (t.paths[key] || 0) + 1;
  t.dirty = true;
  return true;
}

async function flush() {
  if (!today || !today.dirty) return;
  today.dirty = false;
  await kv.set(`analytics:${today.day}`, { views: today.views, visitors: today.base + today.visitors.size, paths: today.paths });
}

async function report(days = 30) {
  const n = Math.max(1, Math.min(Number(days) || 30, KEEP_DAYS));
  await ensureToday();
  if (!kv.status().persistent) await kv.probe();
  const rows = [];
  const paths = {};
  for (let i = n - 1; i >= 0; i -= 1) {
    const day = dayOf(new Date(Date.now() - i * 86_400_000));
    const saved = day === today.day ? { views: today.views, visitors: today.base + today.visitors.size, paths: today.paths } : await kv.get(`analytics:${day}`);
    rows.push({ day, views: saved?.views || 0, visitors: saved?.visitors || 0 });
    for (const [p, v] of Object.entries(saved?.paths || {})) paths[p] = (paths[p] || 0) + v;
  }
  const sum = (list, key) => list.reduce((a, r) => a + r[key], 0);
  const last7 = rows.slice(-7);
  return {
    days: rows,
    totals: { views: sum(rows, 'views'), visitors: sum(rows, 'visitors'), views7: sum(last7, 'views'), visitors7: sum(last7, 'visitors') },
    topPaths: Object.entries(paths).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([path, views]) => ({ path, views })),
    storage: kv.status(),
  };
}

const timer = setInterval(() => void flush().catch(() => {}), 60_000);
timer.unref?.();
for (const signal of ['SIGTERM', 'SIGINT']) process.once(signal, () => { void flush().finally(() => process.exit(0)); });

module.exports = { record, report, flush, cleanPath, _reset: () => { today = null; loading = null; kv._clear(); } };
