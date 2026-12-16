/**
 * Validation des étapes d'une quête.
 * - étape SQL : critères évalués sur l'état de la base et sur ce qui a été exécuté pendant l'étape ;
 * - étape PL/SQL : revue de code (le simulateur n'exécute pas PL/SQL), chaque critère est un motif cherché dans le source.
 */
import type { QuestCell, QuestCheck, QuestCliStep, QuestConfigStep, QuestField, QuestFieldsStep, QuestMatchStep, QuestNetCheck, QuestPlsqlStep, QuestPseudoStep, QuestShellCheck, QuestShellStep, QuestSqlStep } from './types';
import { canonIf, ip2n, maskLen, n2ip, net, parseCidr } from './netaddr';
import { runningConfig } from './netcli';
import type { NetSim } from './netsim';
import type { OracleSession, StmtResult } from './oracleSession';
import { runPseudoTest } from './pseudo';
import { getEntry, resolvePath, type ShellState } from './vshell';

export interface CheckItem {
  ok: boolean;
  label: string;
}
export interface StepVerdict {
  pass: boolean;
  items: CheckItem[];
}

/** Ce qui s'est passé depuis le début de l'étape. */
export interface StepContext {
  results: StmtResult[];
}

const norm = (v: QuestCell): QuestCell => (typeof v === 'number' ? Math.round(v * 100) / 100 : typeof v === 'string' ? v.trim() : v);
const key = (row: QuestCell[]) => JSON.stringify(row.map(norm));

/** Compare deux jeux de lignes, dans l'ordre si `ordered`, sinon comme des ensembles de lignes. */
export function sameRows(actual: QuestCell[][], expected: QuestCell[][], ordered = false): boolean {
  if (actual.length !== expected.length) return false;
  const a = actual.map(key);
  const e = expected.map(key);
  if (ordered) return a.every((x, i) => x === e[i]);
  return [...a].sort().every((x, i) => x === [...e].sort()[i]);
}

function evalCheck(session: OracleSession, c: QuestCheck, ctx: StepContext): boolean {
  try {
    switch (c.t) {
      case 'table': {
        const info = session.tableInfo(c.name);
        if (!info.exists) return false;
        for (const col of c.columns ?? []) {
          const found = info.columns.find((x) => x.name === col.name.toLowerCase());
          if (!found) return false;
          if (col.type && !found.type.toLowerCase().startsWith(col.type.toLowerCase())) return false;
          if (col.notNull && !(found.notNull || found.pk)) return false;
        }
        if (c.pk && JSON.stringify(info.pk) !== JSON.stringify(c.pk.map((x) => x.toLowerCase()))) return false;
        for (const fk of c.fks ?? []) {
          const hit = info.fks.find((x) => x.ref === fk.ref.toLowerCase() && fk.cols.every((col) => x.cols.includes(col.toLowerCase())));
          if (!hit) return false;
        }
        for (const u of c.unique ?? []) {
          if (!info.unique.some((x) => u.length === x.length && u.every((col) => x.includes(col.toLowerCase())))) return false;
        }
        if (c.checks !== undefined && info.checks < c.checks) return false;
        return true;
      }
      case 'query': {
        if (c.committed && session.pendingChanges > 0) return false;
        const { rows } = session.query(c.sql);
        if (c.rows) return sameRows(rows, c.rows, c.ordered);
        return rows.length > 0 && norm(rows[0][0]) === norm(c.scalar ?? null);
      }
      case 'result': {
        const last = [...ctx.results].reverse().find((r) => r.kind === 'select' && r.ok);
        return !!last?.rows && sameRows(last.rows, c.rows, c.ordered);
      }
      case 'error':
        return ctx.results.some((r) => !r.ok && r.code === c.code);
      case 'ran': {
        const re = new RegExp(c.pattern, 'i');
        return ctx.results.some((r) => r.ok && re.test(r.sql.replace(/\s+/g, ' ')));
      }
      case 'autoid':
        return session.hasAutoId(c.table, c.column, c.sequence);
      case 'committed':
        return session.pendingChanges === 0 && ctx.results.some((r) => r.ok && r.kind !== 'select');
    }
  } catch {
    return false;
  }
}

export function checkSqlStep(session: OracleSession, step: QuestSqlStep, ctx: StepContext): StepVerdict {
  const items = step.checks.map((c) => ({ ok: evalCheck(session, c, ctx), label: c.label }));
  return { pass: items.every((i) => i.ok), items };
}

/** Source PL/SQL normalisé : sans commentaires, minuscules (hors littéraux), espaces réduits. */
export function normalizePlsql(src: string): string {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/--.*$/gm, ' ')
    .split(/('(?:[^']|'')*')/g)
    .map((part, i) => (i % 2 ? part : part.toLowerCase()))
    .join('')
    .replace(/\s+/g, ' ')
    .trim();
}

export function checkPlsqlStep(step: QuestPlsqlStep, source: string): StepVerdict {
  const code = normalizePlsql(source);
  const items = step.review.map((r) => ({ ok: new RegExp(r.pattern, 'i').test(code), label: r.label }));
  return { pass: code.length > 0 && items.every((i) => i.ok), items };
}

/** Ce qui s'est passé depuis le début de l'étape, pour une étape « shell » (mini-terminal simulé). */
export interface ShellStepContext {
  cmds: { cmd: string; error: boolean }[];
}

function evalShellCheck(state: ShellState, c: QuestShellCheck, ctx: ShellStepContext): boolean {
  switch (c.t) {
    case 'cwd':
      return resolvePath(state, c.path) === state.cwd;
    case 'ran': {
      let re: RegExp;
      try { re = new RegExp(c.pattern, 'i'); } catch { return false; }
      return ctx.cmds.some((x) => (c.mustError ? x.error : !x.error) && re.test(x.cmd.replace(/\s+/g, ' ')));
    }
    case 'filePresent':
      return !!getEntry(state, resolvePath(state, c.path));
    case 'fileAbsent':
      return !getEntry(state, resolvePath(state, c.path));
    case 'fileEquals': {
      const e = getEntry(state, resolvePath(state, c.path));
      return !!e && e.kind === 'file' && e.content.trim() === c.value.trim();
    }
    case 'fileContains': {
      const e = getEntry(state, resolvePath(state, c.path));
      return !!e && e.kind === 'file' && e.content.includes(c.value);
    }
    case 'fileMode': {
      const e = getEntry(state, resolvePath(state, c.path));
      return !!e && e.mode === c.value;
    }
    case 'userExists':
      return !!state.users[c.name];
    case 'userInGroup':
      return !!state.users[c.name]?.includes(c.group);
    case 'packageInstalled':
      return state.packages.includes(c.name);
    case 'packageAbsent':
      return !state.packages.includes(c.name);
    case 'cronEmpty':
      return state.cron.trim().length === 0;
    case 'cronContains': {
      let re: RegExp;
      try { re = new RegExp(c.pattern); } catch { return false; }
      return re.test(state.cron);
    }
  }
}

export function checkShellStep(state: ShellState, step: QuestShellStep, ctx: ShellStepContext): StepVerdict {
  const items = step.checks.map((c) => ({ ok: evalShellCheck(state, c, ctx), label: c.label }));
  return { pass: items.every((i) => i.ok), items };
}

// ---------------------------------------------------------------- étapes de configuration d'équipements réseau
/** Commandes tapées pendant l'étape : { équipement, ligne, erreur }. */
export interface NetStepContext {
  cmds: { dev: string; cmd: string; error: boolean }[];
}

function evalNetCheck(sim: NetSim, c: QuestNetCheck, ctx: NetStepContext): boolean {
  try {
    switch (c.t) {
      case 'ping': {
        const dst = ip2n(c.to);
        return dst !== null && sim.probe(c.from, dst, 'icmp').ok === (c.expect ?? true);
      }
      case 'tcp': {
        const dst = ip2n(c.to);
        if (dst === null) return false;
        const r = sim.probe(c.from, dst, 'tcp', c.port);
        return c.expect === 'open' ? r.ok : c.expect === 'closed' ? r.kind === 'refused' : !r.ok && r.kind !== 'refused';
      }
      case 'iface': {
        const d = sim.dev(c.device);
        const f = d.ifaces.get(canonIf(c.name) ?? c.name);
        if (!f) return false;
        const ip = sim.ipOf(d, f);
        if (c.ip) {
          const p = parseCidr(c.ip.includes('/') ? c.ip : `${c.ip}/32`);
          const addr = ip2n(c.ip.split('/')[0]);
          if (!ip || !p || addr === null || ip.addr !== addr || maskLen(ip.mask) !== p.len) return false;
        }
        if (c.up !== undefined && (f.admin && sim.linkUp(d, f)) !== c.up) return false;
        if (c.desc && !new RegExp(c.desc, 'i').test(f.desc ?? '')) return false;
        return true;
      }
      case 'hostip': {
        const d = sim.dev(c.device);
        if (!d.host.ip) return false;
        if (c.in) { const p = parseCidr(c.in); if (!p || net(d.host.ip.addr, p.mask) !== p.net) return false; }
        if (c.gw && d.host.gw !== ip2n(c.gw)) return false;
        return true;
      }
      case 'vlan': {
        const d = sim.dev(c.device);
        const exists = d.vlans.has(c.id);
        if (c.absent) return !exists;
        if (!exists) return false;
        if (c.name && d.vlans.get(c.id)!.toLowerCase() !== c.name.toLowerCase()) return false;
        if (c.ports) {
          const have = [...d.ifaces.values()].filter((f) => f.mode === 'access' && f.vlan === c.id && !f.name.startsWith('Vlan')).map((f) => f.name).sort();
          const want = c.ports.map((p) => canonIf(p) ?? p).sort();
          return JSON.stringify(have) === JSON.stringify(want);
        }
        return true;
      }
      case 'port': {
        const d = sim.dev(c.device);
        const f = d.ifaces.get(canonIf(c.name) ?? c.name);
        if (!f) return false;
        if (c.mode && f.mode !== c.mode) return false;
        if (c.vlan !== undefined && f.vlan !== c.vlan) return false;
        if (c.native !== undefined && f.native !== c.native) return false;
        if (c.allowed) { if (f.allowed === 'all' || JSON.stringify([...f.allowed].sort((a, b) => a - b)) !== JSON.stringify([...c.allowed].sort((a, b) => a - b))) return false; }
        if (c.up !== undefined && (f.admin && sim.linkUp(d, f)) !== c.up) return false;
        return true;
      }
      case 'route': {
        const d = sim.dev(c.device);
        const p = parseCidr(c.prefix);
        if (!p) return false;
        const r = sim.routeTable(d).find((x) => x.net === p.net && x.mask === p.mask);
        if (c.absent) return !r;
        if (!r) return false;
        if (c.code && !r.code.startsWith(c.code)) return false;
        if (c.via && r.via !== ip2n(c.via)) return false;
        return true;
      }
      case 'ospf':
        return sim.ospfNeighbors(sim.dev(c.device)).length >= c.neighbors;
      case 'cfg': {
        const has = new RegExp(c.pattern, 'im').test(runningConfig(sim, sim.dev(c.device)));
        return c.absent ? !has : has;
      }
      case 'ran': {
        const re = new RegExp(c.pattern, 'i');
        return ctx.cmds.some((x) => !x.error && (!c.device || x.dev === c.device) && re.test(x.cmd.replace(/\s+/g, ' ')));
      }
      case 'nat':
        return sim.dev(c.device).natTable.length >= c.min;
    }
  } catch {
    return false;
  }
}

export function checkCliStep(sim: NetSim, step: QuestCliStep, ctx: NetStepContext): StepVerdict {
  const items = step.checks.map((c) => ({ ok: evalNetCheck(sim, c, ctx), label: c.label }));
  return { pass: items.every((i) => i.ok), items };
}

// ---------------------------------------------------------------- étapes « réponses » (lecture de trame, calculs, journaux)
const stripAnswer = (v: string | number): string => String(v).trim().toLowerCase().replace(/\s+/g, '').replace(/^0x/, '').replace(/[.;]+$/, '').replace(/[“”"']/g, '');
const asNumber = (v: string | number): number | null => {
  const t = String(v).trim().replace(',', '.').replace(/\s+/g, '');
  return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : null;
};
function sameAnswer(given: string, f: QuestField): boolean {
  const options = [f.answer, ...(f.accept ?? [])];
  const g = asNumber(given);
  for (const o of options) {
    const on = asNumber(o);
    if (on !== null && g !== null) { if (Math.abs(on - g) <= (f.tol ?? 0)) return true; continue; }
    const a = stripAnswer(given), b = stripAnswer(o);
    if (a === b) return true;
    // listes (ports, VLAN…) : même ensemble, quel que soit l'ordre ou le séparateur
    if (/[,;/]/.test(String(o))) {
      const set = (x: string) => x.split(/[,;/]/).map((y) => stripAnswer(y)).filter(Boolean).sort().join(',');
      if (set(given) === set(String(o))) return true;
    }
  }
  return false;
}
export function checkFieldsStep(step: QuestFieldsStep, values: Record<string, string>): StepVerdict {
  const items = step.fields.map((f) => ({ ok: (values[f.id] ?? '').trim() !== '' && sameAnswer(values[f.id], f), label: f.label }));
  return { pass: items.every((i) => i.ok), items };
}

// ---------------------------------------------------------------- étapes « fichier de configuration »
/** Source normalisé : commentaires (#, ;, //) retirés, minuscules, espaces réduits. */
export function normalizeConfig(src: string): string {
  return src
    .split('\n')
    .filter((l) => !/^\s*(#|;|\/\/)/.test(l))
    .join('\n')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}
export function checkConfigStep(step: QuestConfigStep, source: string): StepVerdict {
  const code = normalizeConfig(source);
  const items = step.review.map((r) => ({ ok: new RegExp(r.pattern, 'i').test(code), label: r.label }));
  return { pass: code.length > 0 && items.every((i) => i.ok), items };
}

// ---------------------------------------------------------------- étapes « pseudo-code exécuté »
/** Exécute réellement le pseudo-code source contre chaque scénario de test (voir lib/pseudo.ts). */
export function checkPseudoStep(step: QuestPseudoStep, source: string): StepVerdict {
  const items = step.tests.map((t) => ({ ok: runPseudoTest(source, t).ok, label: t.label }));
  return { pass: source.trim().length > 0 && items.every((i) => i.ok), items };
}

// ---------------------------------------------------------------- étapes « tableau de bord » (classement par catégorie)
export function checkMatchStep(step: QuestMatchStep, selections: Record<string, string>): StepVerdict {
  const items = step.items.map((it) => ({ ok: !!selections[it.id] && selections[it.id] === step.answer[it.id], label: it.label }));
  return { pass: items.every((i) => i.ok), items };
}
void n2ip;
