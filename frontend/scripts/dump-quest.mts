/**
 * Outil de rédaction : exécute les solutions d'une quête réseau jusqu'à une étape donnée, puis lance une commande sur un équipement
 * et affiche sa sortie (pour fabriquer des documents d'exercice fidèles au simulateur).
 * Usage : npx tsx scripts/dump-quest.mts <module> <quête> <étape> <équipement> "<commande>" ["<commande>" ...]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NetSim } from '../src/lib/netsim.ts';
import type { Quest } from '../src/lib/types.ts';

const [mod, id, upTo, dev, ...cmds] = process.argv.slice(2);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../content/modules');
const q = JSON.parse(fs.readFileSync(path.join(root, mod, 'quests', `${id}.json`), 'utf8')) as Quest;
const sim = new NetSim(q.net!);
for (const st of q.steps) {
  if (st.kind === 'cli') for (const b of st.solution) for (const l of b.lines) sim.exec(b.device, l);
  if (st.id === upTo) break;
}
for (const c of cmds) process.stdout.write(`${sim.exec(dev, c).output}\n`);
