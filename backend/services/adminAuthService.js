const crypto = require('crypto');

const SESSION_TTL_MS = 2 * 60 * 60 * 1000; // 2 heures max par session admin
const TOTP_STEP_SEC = 30;
const TOTP_WINDOW = 1; // ±30 s de dérive horloge
const MAX_LOGIN_FAILURES = 5;
const LOCKOUT_MS = 15 * 60 * 1000; // 15 min de blocage après 5 échecs

const bootEntropy = crypto.randomBytes(32);
const activeTokens = new Map(); // jti -> expiresAt
const revokedTokens = new Map(); // jti -> expiresAt
const usedTotpSteps = new Map(); // step -> expiresAt (anti-rejeu)
const failedAttempts = new Map(); // ip -> { count, lockedUntil }

const sha256 = (value) => crypto.createHash('sha256').update(String(value)).digest();

function safeEqualString(a, b) {
  return crypto.timingSafeEqual(sha256(a), sha256(b));
}

function getPassword() {
  return (process.env.ADMIN_PASSWORD || '').trim();
}

function getTotpSecret() {
  return (process.env.ADMIN_TOTP_SECRET || '').replace(/[\s-]+/g, '').toUpperCase();
}

function isConfigured() {
  return Boolean(getPassword());
}

function isTotpRequired() {
  return Boolean(getTotpSecret());
}

function decodeBase32(input) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const clean = String(input || '').replace(/[\s=-]+/g, '').toUpperCase();
  if (!clean) return Buffer.alloc(0);
  let bits = 0;
  let value = 0;
  const out = [];
  for (const ch of clean) {
    const idx = alphabet.indexOf(ch);
    if (idx < 0) throw new Error('Secret TOTP Base32 invalide.');
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

function generateTotpAtStep(secretBase32, step) {
  const key = decodeBase32(secretBase32);
  if (!key.length) throw new Error('Secret TOTP vide.');
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(step));
  const hmac = crypto.createHmac('sha1', key).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(binary % 1_000_000).padStart(6, '0');
}

function generateTotp(secretBase32, nowMs = Date.now()) {
  const step = Math.floor(nowMs / 1000 / TOTP_STEP_SEC);
  return generateTotpAtStep(secretBase32, step);
}

function cleanupMaps(now = Date.now()) {
  for (const [key, exp] of usedTotpSteps) if (exp <= now) usedTotpSteps.delete(key);
  for (const [key, exp] of activeTokens) if (exp <= now) activeTokens.delete(key);
  for (const [key, exp] of revokedTokens) if (exp <= now) revokedTokens.delete(key);
  for (const [ip, rec] of failedAttempts) {
    if (rec.lockedUntil && rec.lockedUntil <= now) failedAttempts.delete(ip);
  }
}

function verifyTotp(code, nowMs = Date.now()) {
  const secret = getTotpSecret();
  if (!secret) return true;
  const cleanCode = String(code || '').replace(/\s+/g, '');
  if (!/^\d{6}$/.test(cleanCode)) return false;

  cleanupMaps(nowMs);
  const currentStep = Math.floor(nowMs / 1000 / TOTP_STEP_SEC);
  for (let delta = -TOTP_WINDOW; delta <= TOTP_WINDOW; delta += 1) {
    const step = currentStep + delta;
    if (step < 0) continue;
    const expected = generateTotpAtStep(secret, step);
    if (safeEqualString(cleanCode, expected)) {
      if (usedTotpSteps.has(step)) return false; // anti-rejeu
      usedTotpSteps.set(step, nowMs + (TOTP_WINDOW + 2) * TOTP_STEP_SEC * 1000);
      return true;
    }
  }
  return false;
}

function signingKey() {
  const custom = (process.env.ADMIN_SESSION_SECRET || '').trim();
  if (custom) return sha256(`akademia-admin:${custom}`);
  return crypto
    .createHmac('sha256', bootEntropy)
    .update(`akademia-admin:${getPassword()}:${getTotpSecret()}`)
    .digest();
}

function issueSessionToken(nowMs = Date.now()) {
  cleanupMaps(nowMs);
  const jti = crypto.randomBytes(16).toString('hex');
  const exp = nowMs + SESSION_TTL_MS;
  const payload = Buffer.from(JSON.stringify({ jti, exp }), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', signingKey()).update(payload).digest('base64url');
  activeTokens.set(jti, exp);
  return { token: `adm.${payload}.${sig}`, expiresAt: new Date(exp).toISOString() };
}

function verifySessionToken(token, nowMs = Date.now()) {
  if (!token || typeof token !== 'string' || !token.startsWith('adm.')) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [, payload, sig] = parts;
  if (!payload || !sig) return false;
  const expectedSig = crypto.createHmac('sha256', signingKey()).update(payload).digest('base64url');
  if (!safeEqualString(sig, expectedSig)) return false;
  let parsed;
  try {
    parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch {
    return false;
  }
  if (!parsed?.jti || !Number.isFinite(parsed.exp) || parsed.exp <= nowMs) return false;
  if (revokedTokens.has(parsed.jti)) return false;
  return true;
}

function revokeSessionToken(token) {
  if (!token || typeof token !== 'string' || !token.startsWith('adm.')) return;
  const parts = token.split('.');
  if (parts.length !== 3) return;
  try {
    const parsed = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    if (parsed?.jti && Number.isFinite(parsed.exp)) {
      activeTokens.delete(parsed.jti);
      revokedTokens.set(parsed.jti, parsed.exp);
    }
  } catch {
    /* ignore */
  }
}

function checkIpLock(ip, nowMs = Date.now()) {
  cleanupMaps(nowMs);
  const rec = failedAttempts.get(ip);
  if (rec?.lockedUntil && rec.lockedUntil > nowMs) {
    const retryAfterSec = Math.ceil((rec.lockedUntil - nowMs) / 1000);
    const err = new Error(`Trop de tentatives échouées. Réessaie dans ${Math.ceil(retryAfterSec / 60)} min.`);
    err.status = 429;
    err.retryAfterSec = retryAfterSec;
    throw err;
  }
}

function recordFailure(ip, nowMs = Date.now()) {
  const prev = failedAttempts.get(ip) || { count: 0, lockedUntil: 0 };
  const count = prev.count + 1;
  const lockedUntil = count >= MAX_LOGIN_FAILURES ? nowMs + LOCKOUT_MS : 0;
  failedAttempts.set(ip, { count, lockedUntil });
}

function clearFailures(ip) {
  failedAttempts.delete(ip);
}

function login({ password, totp, ip = 'unknown' }, nowMs = Date.now()) {
  const secret = getPassword();
  if (!secret) {
    const err = new Error('Administration désactivée : définissez ADMIN_PASSWORD sur le serveur.');
    err.status = 503;
    throw err;
  }
  checkIpLock(ip, nowMs);

  const passOk = Boolean(password && safeEqualString(password, secret));
  if (!passOk) {
    recordFailure(ip, nowMs);
    const err = new Error('Mot de passe ou code 2FA invalide.');
    err.status = 401;
    throw err;
  }

  if (isTotpRequired()) {
    const totpOk = verifyTotp(totp, nowMs);
    if (!totpOk) {
      recordFailure(ip, nowMs);
      const err = new Error(totp ? 'Code 2FA invalide ou déjà utilisé.' : 'Code 2FA requis.');
      err.status = 401;
      err.totpRequired = true;
      throw err;
    }
  }

  clearFailures(ip);
  return {
    ...issueSessionToken(nowMs),
    totpRequired: isTotpRequired(),
  };
}

function verifyRequestAuth(authHeader) {
  const secret = getPassword();
  if (!secret) return { ok: false, status: 503, error: 'Administration désactivée : définissez ADMIN_PASSWORD sur le serveur.' };

  const header = String(authHeader || '');
  let provided = '';
  const basic = header.match(/^Basic\s+(.+)$/i);
  const bearer = header.match(/^Bearer\s+(.+)$/i);
  if (basic) {
    const decoded = Buffer.from(basic[1], 'base64').toString('utf8');
    const idx = decoded.indexOf(':');
    provided = idx >= 0 ? decoded.slice(idx + 1) : '';
  } else if (bearer) {
    provided = bearer[1].trim();
  }

  if (provided.startsWith('adm.') && verifySessionToken(provided)) {
    return { ok: true, token: provided };
  }

  // Si la 2FA TOTP est activée, l'authentification directe par mot de passe seul est refusée :
  // il faut passer par POST /api/admin/login pour obtenir un jeton de session signé.
  if (!isTotpRequired() && provided && safeEqualString(provided, secret)) {
    return { ok: true, token: null };
  }

  return { ok: false, status: 401, error: 'Accès administrateur requis', totpRequired: isTotpRequired() };
}

function _clearForTests() {
  activeTokens.clear();
  revokedTokens.clear();
  usedTotpSteps.clear();
  failedAttempts.clear();
}

module.exports = {
  _clearForTests,
  generateTotp,
  isConfigured,
  isTotpRequired,
  login,
  revokeSessionToken,
  verifyRequestAuth,
  verifySessionToken,
  verifyTotp,
};
