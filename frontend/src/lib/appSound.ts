/**
 * Musique de fond générative de la plateforme (hors mission en cours, qui garde sa propre ambiance
 * tendue — voir `ambience.ts`) : une nappe douce et un arpège entraînant, en boucle, générés avec
 * Web Audio (aucun fichier). Ne démarre qu'après un geste de l'utilisateur ; coupable à tout moment.
 * Partage le même réglage « son coupé » que les missions, pour un seul bouton de contrôle global.
 */
import { isMuted, setMuted as setQuestMuted } from './ambience';

export { isMuted };

/** Coupe ou réactive le son partout sur la plateforme (missions comprises) depuis un seul réglage. */
export function setGlobalMuted(m: boolean) {
  setQuestMuted(m); // persiste le réglage et ajuste l'ambiance de mission si elle tourne
  applyMuteToAppSound(m);
}

// Deux accords qui alternent lentement, avec leur gamme pentatonique assortie pour l'arpège.
const CHORDS: { pad: number[]; scale: number[] }[] = [
  { pad: [130.81, 164.81, 196.0], scale: [261.63, 293.66, 329.63, 392.0, 440.0] }, // Do majeur
  { pad: [174.61, 220.0, 261.63], scale: [349.23, 392.0, 440.0, 523.25, 587.33] }, // Fa majeur
];

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let padGain: GainNode | null = null;
let timers: number[] = [];
let nodes: AudioScheduledSourceNode[] = [];
let chordIdx = 0;
let stepIdx = 0;

function buildPad(c: AudioContext, g: GainNode, freqs: number[]) {
  const filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  filter.connect(g);
  const local: AudioScheduledSourceNode[] = [];
  for (const f of freqs) {
    const o = c.createOscillator();
    const gn = c.createGain();
    o.type = 'triangle';
    o.frequency.value = f;
    gn.gain.value = 0.1;
    o.connect(gn).connect(filter);
    o.start();
    local.push(o);
  }
  return local;
}

export function startAppSound() {
  if (ctx || typeof window === 'undefined') return;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return;
  try {
    ctx = new AC();
    const c = ctx;
    master = c.createGain();
    master.gain.value = 0;
    master.connect(c.destination);
    master.gain.setTargetAtTime(isMuted() ? 0 : 0.22, c.currentTime, 1.4);

    padGain = c.createGain();
    padGain.gain.value = 0.9;
    padGain.connect(master);
    chordIdx = 0;
    nodes = buildPad(c, padGain, CHORDS[chordIdx].pad);

    // Petit arpège « music-box », discret, qui donne l'allant : une note pincée toutes les ~620ms.
    const pluck = (freq: number) => {
      if (!ctx || !master) return;
      const o = ctx.createOscillator();
      const gn = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = freq;
      gn.gain.setValueAtTime(0.0001, ctx.currentTime);
      gn.gain.exponentialRampToValueAtTime(0.07, ctx.currentTime + 0.02);
      gn.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.55);
      o.connect(gn).connect(master);
      o.start();
      o.stop(ctx.currentTime + 0.6);
    };
    stepIdx = 0;
    timers.push(window.setInterval(() => {
      const scale = CHORDS[chordIdx].scale;
      pluck(scale[stepIdx % scale.length]);
      stepIdx += 1;
    }, 620));

    // Changement d'accord toutes les ~11s, avec un fondu croisé doux pour rester discret.
    timers.push(window.setInterval(() => {
      if (!ctx || !padGain) return;
      const prevNodes = nodes;
      const prevGain = padGain;
      prevGain.gain.setTargetAtTime(0, ctx.currentTime, 1.5);
      window.setTimeout(() => {
        prevNodes.forEach((n) => { try { n.stop(); } catch { /* déjà arrêté */ } });
      }, 2200);
      chordIdx = (chordIdx + 1) % CHORDS.length;
      const g = ctx.createGain();
      g.gain.value = 0;
      g.connect(master!);
      g.gain.setTargetAtTime(0.9, ctx.currentTime, 1.5);
      padGain = g;
      nodes = buildPad(ctx, g, CHORDS[chordIdx].pad);
    }, 11000));
  } catch {
    ctx = null;
  }
}

export function stopAppSound() {
  timers.forEach((t) => window.clearInterval(t));
  timers = [];
  const c = ctx;
  if (master && c) master.gain.setTargetAtTime(0, c.currentTime, 0.3);
  window.setTimeout(() => {
    nodes.forEach((n) => { try { n.stop(); } catch { /* déjà arrêté */ } });
    nodes = [];
    void c?.close();
  }, 900);
  ctx = null;
  master = null;
  padGain = null;
}

/** Répercute un changement de volume (bouton de coupure global) sur la musique de fond en cours. */
export function applyMuteToAppSound(m: boolean) {
  if (master && ctx) master.gain.setTargetAtTime(m ? 0 : 0.22, ctx.currentTime, 0.3);
}
