/**
 * Petits sons ponctuels, déclenchés par des événements précis — jamais de musique en continu :
 * clic sur un bouton, un personnage qui parle (Nimbo ou le contact mystérieux des missions),
 * badge débloqué, passage de niveau, mission terminée. Générés avec Web Audio (aucun fichier),
 * et coupables à tout moment via le même réglage que l'ambiance des missions.
 */
import { isMuted, setMuted as setQuestMuted } from './ambience';

export { isMuted };

/** Coupe ou réactive tous les sons de la plateforme (clics, voix, badges, missions comprises). */
export function setGlobalMuted(m: boolean) {
  setQuestMuted(m);
}

let ctx: AudioContext | null = null;
function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (ctx) {
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  try { ctx = new AC(); return ctx; } catch { return null; }
}

function tone(freq: number, len: number, vol: number, type: OscillatorType, delay = 0) {
  if (isMuted()) return;
  const c = getCtx();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.012, len / 4));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
  o.connect(g).connect(c.destination);
  o.start(t0);
  o.stop(t0 + len + 0.02);
}

/** Petit clic discret, au clic sur un bouton. */
export function sfxClick() { tone(850, 0.05, 0.05, 'square'); }

/** Léger « blip », quand un personnage (Nimbo, le contact mystérieux…) prend la parole. */
export function sfxSpeak() { tone(620, 0.07, 0.035, 'sine'); }

/** Petit carillon ascendant, pour un badge débloqué. */
export function sfxBadge() {
  tone(523.25, 0.14, 0.08, 'triangle');
  tone(659.25, 0.14, 0.08, 'triangle', 0.09);
  tone(783.99, 0.22, 0.09, 'triangle', 0.18);
}

/** Fanfare un peu plus franche, pour un passage de niveau. */
export function sfxLevelUp() {
  tone(392.0, 0.12, 0.09, 'triangle');
  tone(523.25, 0.12, 0.09, 'triangle', 0.1);
  tone(659.25, 0.12, 0.09, 'triangle', 0.2);
  tone(783.99, 0.32, 0.1, 'triangle', 0.3);
}

/** Accord final chaleureux, pour une mission réussie. */
export function sfxMissionComplete() {
  tone(261.63, 0.5, 0.07, 'sine');
  tone(329.63, 0.5, 0.06, 'sine', 0.05);
  tone(392.0, 0.5, 0.06, 'sine', 0.1);
  tone(523.25, 0.7, 0.07, 'sine', 0.2);
}
