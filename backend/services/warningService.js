const progressService = require('./progressService');

// Avertissements reçus par l'élève : stockés dans son dossier de modération (app_metadata, écrit uniquement par le serveur).
// « En attente » = pas encore confirmé par l'élève (« J'ai compris »).
function pending(moderation) {
  const list = Array.isArray(moderation?.warnings) ? moderation.warnings : [];
  return list.filter((w) => !w.ackAt).map((w) => ({ id: w.id || w.at, at: w.at, reason: w.reason }));
}

// Marque comme lus les avertissements demandés (ou tous si ids est absent) ; renvoie ceux qui restent en attente.
async function acknowledge(userId, moderation, ids) {
  const list = Array.isArray(moderation?.warnings) ? moderation.warnings : [];
  const wanted = Array.isArray(ids) ? new Set(ids.map(String)) : null;
  const now = new Date().toISOString();
  let changed = false;
  const warnings = list.map((w) => {
    if (w.ackAt || (wanted && !wanted.has(String(w.id || w.at)))) return w;
    changed = true;
    return { ...w, ackAt: now };
  });
  if (changed) await progressService.setUserModeration(userId, { ...moderation, warnings });
  return pending({ warnings });
}

module.exports = { pending, acknowledge };
