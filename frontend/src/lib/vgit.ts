/**
 * Moteur Git simulé en mémoire pour le mini-shell `vshell.ts`.
 * Persiste l'état du dépôt dans `.git/` au sein de l'arborescence virtuelle (`VDir`),
 * afin que les commandes Unix (`ls -a`, `cat .git/HEAD`) et les vérifications
 * déclaratives (`filePresent`, `fileContains`, `fileEquals`) fonctionnent nativement.
 */
import type { Output, ShellState, VDir, VEntry, VFile } from './vshell';

export interface GitCommit {
  hash: string;
  parents: string[];
  tree: Record<string, string>; // chemin relatif -> contenu
  author: string;
  email: string;
  date: string;
  message: string;
}

export interface GitTagMeta {
  target: string;
  annotated: boolean;
  message?: string;
  tagger?: string;
}

export interface GitRemoteState {
  url: string;
  branches: Record<string, string>; // branch -> hash
  commits: Record<string, GitCommit>;
  tags: Record<string, GitTagMeta>;
}

export interface GitStashEntry {
  message: string;
  branch: string;
  files: Record<string, string>;
  index: Record<string, string>;
}

export interface GitConfig {
  userName: string;
  userEmail: string;
  remotes: Record<string, string>;
}

export interface GitHelpers {
  resolvePath: (state: ShellState, p: string) => string;
  getEntry: (state: ShellState, absPath: string) => VEntry | null;
  cloneAlong: (state: ShellState, absPath: string) => ShellState;
  getParentDir: (state: ShellState, absPath: string) => { parent: VDir; name: string } | null;
  dir: (children?: Record<string, VEntry>, mode?: string) => VDir;
  file: (content?: string, mode?: string) => VFile;
}

const ok = (state: ShellState, output = ''): Output => ({ state: { ...state, lastError: false }, output, error: false });
const err = (state: ShellState, output: string): Output => ({ state: { ...state, lastError: true }, output, error: true });

function sha1Hex(input: string): string {
  // Hachage déterministe 40 caractères hexadécimaux (FNV-1a étendu sur 5 mots de 32 bits)
  const seeds = [0x811c9dc5, 0x9e3779b9, 0x85ebca6b, 0xc2b2ae35, 0x27d4eb2f];
  return seeds
    .map((seed, k) => {
      let h = seed >>> 0;
      for (let i = 0; i < input.length; i++) {
        h ^= input.charCodeAt(i) + k * 31;
        h = Math.imul(h, 0x01000193) >>> 0;
      }
      return h.toString(16).padStart(8, '0');
    })
    .join('');
}

function writeVFile(state: ShellState, helpers: GitHelpers, absPath: string, content: string, mode = '644'): ShellState {
  const parts = absPath.split('/').filter(Boolean);
  let s = state;
  let acc = '';
  for (let i = 0; i < parts.length - 1; i++) {
    acc += '/' + parts[i];
    if (!helpers.getEntry(s, acc)) {
      s = helpers.cloneAlong(s, acc);
      const pd = helpers.getParentDir(s, acc);
      if (pd) pd.parent.children[pd.name] = helpers.dir();
    }
  }
  s = helpers.cloneAlong(s, absPath);
  const pd = helpers.getParentDir(s, absPath);
  if (pd) pd.parent.children[pd.name] = helpers.file(content, mode);
  return s;
}

function deleteVEntry(state: ShellState, helpers: GitHelpers, absPath: string): ShellState {
  if (!helpers.getEntry(state, absPath)) return state;
  const s = helpers.cloneAlong(state, absPath);
  const pd = helpers.getParentDir(s, absPath);
  if (pd) delete pd.parent.children[pd.name];
  return s;
}

function readVText(state: ShellState, helpers: GitHelpers, absPath: string): string | null {
  const e = helpers.getEntry(state, absPath);
  return e && e.kind === 'file' ? e.content : null;
}

function readJson<T>(state: ShellState, helpers: GitHelpers, absPath: string, fallback: T): T {
  const txt = readVText(state, helpers, absPath);
  if (!txt) return fallback;
  try {
    return JSON.parse(txt) as T;
  } catch {
    return fallback;
  }
}

function findRepoRoot(state: ShellState, helpers: GitHelpers): string | null {
  let cur = state.cwd;
  while (true) {
    const gitDir = cur === '/' ? '/.git' : `${cur}/.git`;
    const e = helpers.getEntry(state, gitDir);
    if (e && e.kind === 'dir') return cur;
    if (cur === '/') return null;
    const idx = cur.lastIndexOf('/');
    cur = idx <= 0 ? '/' : cur.slice(0, idx);
  }
}

function globalConfigPath(state: ShellState): string {
  return `/home/${state.user}/.gitconfig`;
}

function loadGlobalConfig(state: ShellState, helpers: GitHelpers): { userName?: string; userEmail?: string } {
  const raw = readVText(state, helpers, globalConfigPath(state));
  if (!raw) return {};
  const nameM = /name\s*=\s*(.+)/i.exec(raw);
  const emailM = /email\s*=\s*(.+)/i.exec(raw);
  return {
    userName: nameM?.[1]?.trim(),
    userEmail: emailM?.[1]?.trim(),
  };
}

function saveGlobalConfig(state: ShellState, helpers: GitHelpers, key: string, value: string): ShellState {
  const cur = loadGlobalConfig(state, helpers);
  if (key === 'user.name') cur.userName = value;
  if (key === 'user.email') cur.userEmail = value;
  const lines = ['[user]'];
  if (cur.userName) lines.push(`\tname = ${cur.userName}`);
  if (cur.userEmail) lines.push(`\temail = ${cur.userEmail}`);
  return writeVFile(state, helpers, globalConfigPath(state), lines.join('\n') + '\n');
}

function loadRepoConfig(state: ShellState, helpers: GitHelpers, root: string): GitConfig {
  const g = loadGlobalConfig(state, helpers);
  const local = readJson<Partial<GitConfig>>(state, helpers, `${root}/.git/config`, {});
  return {
    userName: local.userName || g.userName || state.user,
    userEmail: local.userEmail || g.userEmail || `${state.user}@avenir-formation.org`,
    remotes: local.remotes ?? {},
  };
}

function saveRepoConfig(state: ShellState, helpers: GitHelpers, root: string, cfg: GitConfig): ShellState {
  return writeVFile(state, helpers, `${root}/.git/config`, JSON.stringify(cfg, null, 2));
}

function readGitignore(state: ShellState, helpers: GitHelpers, root: string): string[] {
  const txt = readVText(state, helpers, `${root}/.gitignore`);
  if (!txt) return [];
  return txt
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'));
}

function isIgnored(relPath: string, patterns: string[]): boolean {
  for (const raw of patterns) {
    const p = raw.replace(/^\//, '').replace(/\/$/, '');
    if (!p) continue;
    if (relPath === p || relPath.startsWith(p + '/') || relPath.split('/').includes(p)) return true;
    const regexStr = '^' + p.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$';
    try {
      const re = new RegExp(regexStr);
      if (re.test(relPath) || re.test(relPath.split('/').pop() ?? '')) return true;
    } catch { /* motif invalide ignoré */ }
  }
  return false;
}

function walkWorktree(state: ShellState, helpers: GitHelpers, root: string, includeIgnored = false): Record<string, string> {
  const rootEntry = helpers.getEntry(state, root);
  if (!rootEntry || rootEntry.kind !== 'dir') return {};
  const patterns = includeIgnored ? [] : readGitignore(state, helpers, root);
  const out: Record<string, string> = {};
  const walk = (d: VDir, prefix: string) => {
    for (const [name, child] of Object.entries(d.children).sort((a, b) => a[0].localeCompare(b[0]))) {
      if (name === '.git') continue;
      const rel = prefix ? `${prefix}/${name}` : name;
      if (!includeIgnored && isIgnored(rel, patterns)) continue;
      if (child.kind === 'dir') walk(child, rel);
      else out[rel] = child.content;
    }
  };
  walk(rootEntry, '');
  return out;
}

function readHead(state: ShellState, helpers: GitHelpers, root: string): { branch: string | null; refPath: string | null; detachedHash: string | null } {
  const raw = (readVText(state, helpers, `${root}/.git/HEAD`) ?? 'ref: refs/heads/main').trim();
  if (raw.startsWith('ref: ')) {
    const refPath = raw.slice(5).trim();
    const branch = refPath.startsWith('refs/heads/') ? refPath.slice('refs/heads/'.length) : refPath;
    return { branch, refPath, detachedHash: null };
  }
  return { branch: null, refPath: null, detachedHash: raw };
}

function resolveRef(state: ShellState, helpers: GitHelpers, root: string, ref: string): string | null {
  if (!ref) return null;
  // HEAD~n ou HEAD^
  const tilde = /^(.+)~(\d*)$/.exec(ref);
  if (tilde) {
    const base = resolveRef(state, helpers, root, tilde[1]);
    if (!base) return null;
    const count = tilde[2] ? Number(tilde[2]) : 1;
    const commits = readJson<Record<string, GitCommit>>(state, helpers, `${root}/.git/objects/commits.json`, {});
    let cur: string | null = base;
    for (let i = 0; i < count && cur; i++) cur = commits[cur]?.parents[0] ?? null;
    return cur;
  }
  const caret = /^(.+)\^(\d*)$/.exec(ref);
  if (caret) {
    const base = resolveRef(state, helpers, root, caret[1]);
    if (!base) return null;
    const idx = caret[2] ? Math.max(0, Number(caret[2]) - 1) : 0;
    const commits = readJson<Record<string, GitCommit>>(state, helpers, `${root}/.git/objects/commits.json`, {});
    return commits[base]?.parents[idx] ?? null;
  }
  if (ref === 'HEAD') {
    const head = readHead(state, helpers, root);
    if (head.detachedHash) return head.detachedHash;
    if (head.refPath) return readVText(state, helpers, `${root}/.git/${head.refPath}`)?.trim() || null;
    return null;
  }
  // Branch
  const branchHash = readVText(state, helpers, `${root}/.git/refs/heads/${ref}`)?.trim();
  if (branchHash) return branchHash;
  // Tag
  const tagHash = readVText(state, helpers, `${root}/.git/refs/tags/${ref}`)?.trim();
  if (tagHash) return tagHash;
  // Remote branch (ex. origin/main)
  const remoteHash = readVText(state, helpers, `${root}/.git/refs/remotes/${ref}`)?.trim();
  if (remoteHash) return remoteHash;
  // Commit SHA-1 complet ou abrégé (>= 4 chars)
  const commits = readJson<Record<string, GitCommit>>(state, helpers, `${root}/.git/objects/commits.json`, {});
  if (commits[ref]) return ref;
  if (ref.length >= 4) {
    const hits = Object.keys(commits).filter((h) => h.startsWith(ref));
    if (hits.length === 1) return hits[0];
  }
  return null;
}

function listBranches(state: ShellState, helpers: GitHelpers, root: string): Record<string, string> {
  const dir = helpers.getEntry(state, `${root}/.git/refs/heads`);
  const out: Record<string, string> = {};
  if (!dir || dir.kind !== 'dir') return out;
  const walk = (d: VDir, prefix: string) => {
    for (const [k, v] of Object.entries(d.children)) {
      const name = prefix ? `${prefix}/${k}` : k;
      if (v.kind === 'dir') walk(v, name);
      else out[name] = v.content.trim();
    }
  };
  walk(dir, '');
  return out;
}

function listTags(state: ShellState, helpers: GitHelpers, root: string): Record<string, string> {
  const dir = helpers.getEntry(state, `${root}/.git/refs/tags`);
  const out: Record<string, string> = {};
  if (!dir || dir.kind !== 'dir') return out;
  for (const [k, v] of Object.entries(dir.children)) {
    if (v.kind === 'file') out[k] = v.content.trim();
  }
  return out;
}

function loadCommits(state: ShellState, helpers: GitHelpers, root: string): Record<string, GitCommit> {
  return readJson<Record<string, GitCommit>>(state, helpers, `${root}/.git/objects/commits.json`, {});
}

function loadIndex(state: ShellState, helpers: GitHelpers, root: string): Record<string, string> {
  return readJson<Record<string, string>>(state, helpers, `${root}/.git/index`, {});
}

function saveIndex(state: ShellState, helpers: GitHelpers, root: string, index: Record<string, string>): ShellState {
  return writeVFile(state, helpers, `${root}/.git/index`, JSON.stringify(index, null, 2));
}

function syncWorktreeToTree(state: ShellState, helpers: GitHelpers, root: string, targetTree: Record<string, string>, prevTree: Record<string, string>): ShellState {
  let s = state;
  // Supprime les fichiers suivis qui n'existent plus dans targetTree
  for (const p of Object.keys(prevTree)) {
    if (!(p in targetTree)) {
      s = deleteVEntry(s, helpers, `${root}/${p}`);
    }
  }
  // Écrit les fichiers du targetTree
  for (const [p, content] of Object.entries(targetTree)) {
    s = writeVFile(s, helpers, `${root}/${p}`, content);
  }
  return s;
}

function lineDiff(a: string, b: string): string[] {
  const la = a.split('\n');
  const lb = b.split('\n');
  const out: string[] = [];
  const max = Math.max(la.length, lb.length);
  for (let i = 0; i < max; i++) {
    const va = la[i];
    const vb = lb[i];
    if (va === vb) continue;
    if (va !== undefined) out.push(`-${va}`);
    if (vb !== undefined) out.push(`+${vb}`);
  }
  return out;
}

function formatTreeDiff(fromTree: Record<string, string>, toTree: Record<string, string>, onlyFile?: string): string {
  const keys = Array.from(new Set([...Object.keys(fromTree), ...Object.keys(toTree)])).sort();
  const blocks: string[] = [];
  for (const k of keys) {
    if (onlyFile && k !== onlyFile) continue;
    const a = fromTree[k];
    const b = toTree[k];
    if (a === b) continue;
    blocks.push(`diff --git a/${k} b/${k}`);
    if (a === undefined) blocks.push(`--- /dev/null\n+++ b/${k}`);
    else if (b === undefined) blocks.push(`--- a/${k}\n+++ /dev/null`);
    else blocks.push(`--- a/${k}\n+++ b/${k}`);
    blocks.push(...lineDiff(a ?? '', b ?? ''));
  }
  return blocks.join('\n');
}

function findMergeBase(commits: Record<string, GitCommit>, a: string, b: string): string | null {
  const ancA = new Set<string>();
  const qA = [a];
  while (qA.length) {
    const cur = qA.shift()!;
    if (ancA.has(cur)) continue;
    ancA.add(cur);
    for (const p of commits[cur]?.parents ?? []) qA.push(p);
  }
  const qB = [b];
  const seenB = new Set<string>();
  while (qB.length) {
    const cur = qB.shift()!;
    if (ancA.has(cur)) return cur;
    if (seenB.has(cur)) continue;
    seenB.add(cur);
    for (const p of commits[cur]?.parents ?? []) qB.push(p);
  }
  return null;
}

function isAncestor(commits: Record<string, GitCommit>, maybeAnc: string, desc: string): boolean {
  const q = [desc];
  const seen = new Set<string>();
  while (q.length) {
    const cur = q.shift()!;
    if (cur === maybeAnc) return true;
    if (seen.has(cur)) continue;
    seen.add(cur);
    for (const p of commits[cur]?.parents ?? []) q.push(p);
  }
  return false;
}

function makeCommit(
  state: ShellState,
  helpers: GitHelpers,
  root: string,
  tree: Record<string, string>,
  parents: string[],
  message: string,
  cfg: GitConfig,
): { state: ShellState; commit: GitCommit } {
  const commits = loadCommits(state, helpers, root);
  const seq = Object.keys(commits).length + 1;
  const date = `2026-12-01 09:${String(seq).padStart(2, '0')}:00 +0100`;
  const hash = sha1Hex(JSON.stringify({ tree, parents, message, seq, author: cfg.userName }));
  const commit: GitCommit = {
    hash,
    parents,
    tree: { ...tree },
    author: cfg.userName,
    email: cfg.userEmail,
    date,
    message,
  };
  commits[hash] = commit;
  let s = writeVFile(state, helpers, `${root}/.git/objects/commits.json`, JSON.stringify(commits, null, 2));
  const head = readHead(s, helpers, root);
  if (head.refPath) {
    s = writeVFile(s, helpers, `${root}/.git/${head.refPath}`, hash + '\n');
  } else {
    s = writeVFile(s, helpers, `${root}/.git/HEAD`, hash + '\n');
  }
  return { state: s, commit };
}

function initRepo(state: ShellState, helpers: GitHelpers, root: string, branchName = 'main'): ShellState {
  let s = state;
  const g = loadGlobalConfig(s, helpers);
  const cfg: GitConfig = {
    userName: g.userName || state.user,
    userEmail: g.userEmail || `${state.user}@avenir-formation.org`,
    remotes: {},
  };
  s = writeVFile(s, helpers, `${root}/.git/HEAD`, `ref: refs/heads/${branchName}\n`);
  s = saveRepoConfig(s, helpers, root, cfg);
  s = saveIndex(s, helpers, root, {});
  s = writeVFile(s, helpers, `${root}/.git/objects/commits.json`, '{}');
  s = writeVFile(s, helpers, `${root}/.git/objects/tags.json`, '{}');
  s = writeVFile(s, helpers, `${root}/.git/objects/remotes.json`, '{}');
  s = writeVFile(s, helpers, `${root}/.git/stash.json`, '[]');
  // Assurer que refs/heads et refs/tags existent comme dossiers
  s = helpers.cloneAlong(s, `${root}/.git/refs/heads`);
  const headsDir = helpers.getEntry(s, `${root}/.git/refs/heads`);
  if (!headsDir) {
    s = writeVFile(s, helpers, `${root}/.git/refs/heads/.keep`, '');
    s = deleteVEntry(s, helpers, `${root}/.git/refs/heads/.keep`);
  }
  s = writeVFile(s, helpers, `${root}/.git/refs/tags/.keep`, '');
  s = deleteVEntry(s, helpers, `${root}/.git/refs/tags/.keep`);
  return s;
}

function seedRemoteFromUrl(url: string, user: string): GitRemoteState {
  const repoName = url.split('/').pop()?.replace(/\.git$/, '') || 'projet';
  const baseTree: Record<string, string> = {
    'README.md': `# ${repoName}\n\nProjet Centre Avenir Formation\n`,
    '.gitignore': '*.log\n.env\n',
  };
  const c1: GitCommit = {
    hash: sha1Hex(`init:${repoName}`),
    parents: [],
    tree: baseTree,
    author: 'Equipe ASI',
    email: 'equipe@avenir-formation.org',
    date: '2026-11-28 10:00:00 +0100',
    message: 'Initial commit : structure du projet',
  };
  return {
    url,
    branches: { main: c1.hash },
    commits: { [c1.hash]: c1 },
    tags: {},
  };
}

function relFromCwd(state: ShellState, helpers: GitHelpers, root: string, arg: string): string | null {
  const abs = helpers.resolvePath(state, arg);
  if (abs === root) return '.';
  const prefix = root === '/' ? '/' : root + '/';
  if (!abs.startsWith(prefix)) return null;
  return abs.slice(prefix.length);
}

export function runGit(state: ShellState, rest: string[], helpers: GitHelpers): Output {
  if (!rest.length || rest[0] === '--help' || rest[0] === 'help') {
    return ok(state, 'usage: git <commande> [<args>]\nCommandes : init, clone, config, status, add, commit, diff, log, show, blame, branch, checkout, switch, restore, merge, rebase, reset, revert, tag, stash, remote, fetch, pull, push, rm, mv, clean, archive');
  }
  if (rest[0] === '--version') return ok(state, 'git version 2.43.0');

  const sub = rest[0];
  const args = rest.slice(1);

  // git config (fonctionne même hors dépôt avec --global)
  if (sub === 'config') {
    const isGlobal = args.includes('--global');
    const clean = args.filter((a) => a !== '--global');
    if (clean[0] === '--list' || clean[0] === '-l') {
      const g = loadGlobalConfig(state, helpers);
      const lines: string[] = [];
      if (g.userName) lines.push(`user.name=${g.userName}`);
      if (g.userEmail) lines.push(`user.email=${g.userEmail}`);
      const root = findRepoRoot(state, helpers);
      if (root) {
        const cfg = loadRepoConfig(state, helpers, root);
        for (const [rn, ru] of Object.entries(cfg.remotes)) lines.push(`remote.${rn}.url=${ru}`);
      }
      return ok(state, lines.join('\n'));
    }
    const [key, val] = clean;
    if (!key) return err(state, 'git config : clé attendue (ex. user.name)');
    if (val === undefined) {
      const g = loadGlobalConfig(state, helpers);
      if (key === 'user.name') return ok(state, g.userName ?? '');
      if (key === 'user.email') return ok(state, g.userEmail ?? '');
      return ok(state, '');
    }
    if (isGlobal || !findRepoRoot(state, helpers)) {
      return ok(saveGlobalConfig(state, helpers, key, val), '');
    }
    const root = findRepoRoot(state, helpers)!;
    const cfg = loadRepoConfig(state, helpers, root);
    if (key === 'user.name') cfg.userName = val;
    if (key === 'user.email') cfg.userEmail = val;
    return ok(saveRepoConfig(state, helpers, root, cfg), '');
  }

  // git init
  if (sub === 'init') {
    let branch = 'main';
    const bIdx = args.indexOf('-b');
    const skip = new Set<number>();
    if (bIdx >= 0 && args[bIdx + 1]) {
      branch = args[bIdx + 1];
      skip.add(bIdx);
      skip.add(bIdx + 1);
    }
    const targetArg = args.find((a, i) => !skip.has(i) && !a.startsWith('-'));
    const root = targetArg ? helpers.resolvePath(state, targetArg) : state.cwd;
    let s = state;
    if (!helpers.getEntry(s, root)) {
      const pd = helpers.getParentDir(s, root);
      if (!pd) return err(s, `git init : dossier parent introuvable pour ${targetArg}`);
      s = helpers.cloneAlong(s, root);
      const pd2 = helpers.getParentDir(s, root)!;
      pd2.parent.children[pd2.name] = helpers.dir();
    }
    const already = helpers.getEntry(s, `${root}/.git`);
    s = initRepo(s, helpers, root, branch);
    return ok(s, already ? `Dépôt Git existant réinitialisé dans ${root}/.git/` : `Dépôt Git vide initialisé dans ${root}/.git/`);
  }

  // git clone <url> [dir]
  if (sub === 'clone') {
    const pos = args.filter((a) => !a.startsWith('-'));
    const url = pos[0];
    if (!url) return err(state, 'git clone : URL du dépôt attendue');
    const dirName = pos[1] || url.split('/').pop()?.replace(/\.git$/, '') || 'depot';
    const dest = helpers.resolvePath(state, dirName);
    if (helpers.getEntry(state, dest)) return err(state, `fatal: le chemin de destination '${dirName}' existe déjà`);

    // Vérifier si l'URL correspond à un chemin local existant avec .git
    let remoteData: GitRemoteState | null = null;
    const localCandidate = helpers.resolvePath(state, url);
    if (helpers.getEntry(state, `${localCandidate}/.git`)) {
      const commits = loadCommits(state, helpers, localCandidate);
      const branches = listBranches(state, helpers, localCandidate);
      remoteData = { url, branches, commits, tags: {} };
    } else {
      remoteData = seedRemoteFromUrl(url, state.user);
    }

    let s = state;
    const pd = helpers.getParentDir(s, dest);
    if (!pd) return err(s, `git clone : dossier parent introuvable pour ${dirName}`);
    s = helpers.cloneAlong(s, dest);
    helpers.getParentDir(s, dest)!.parent.children[helpers.getParentDir(s, dest)!.name] = helpers.dir();
    const defaultBranch = remoteData.branches.main ? 'main' : Object.keys(remoteData.branches)[0] || 'main';
    s = initRepo(s, helpers, dest, defaultBranch);
    const cfg = loadRepoConfig(s, helpers, dest);
    cfg.remotes.origin = url;
    s = saveRepoConfig(s, helpers, dest, cfg);
    s = writeVFile(s, helpers, `${dest}/.git/objects/commits.json`, JSON.stringify(remoteData.commits, null, 2));
    s = writeVFile(s, helpers, `${dest}/.git/objects/remotes.json`, JSON.stringify({ origin: remoteData }, null, 2));

    const headHash = remoteData.branches[defaultBranch];
    if (headHash && remoteData.commits[headHash]) {
      const tree = remoteData.commits[headHash].tree;
      s = writeVFile(s, helpers, `${dest}/.git/refs/heads/${defaultBranch}`, headHash + '\n');
      s = writeVFile(s, helpers, `${dest}/.git/refs/remotes/origin/${defaultBranch}`, headHash + '\n');
      s = saveIndex(s, helpers, dest, tree);
      s = syncWorktreeToTree(s, helpers, dest, tree, {});
    }
    return ok(s, `Clonage dans '${dirName}'...\nremote: Énumération des objets effectuée.\nRéception d'objets: 100%, fait.`);
  }

  // Toutes les commandes suivantes exigent d'être dans un dépôt Git
  const root = findRepoRoot(state, helpers);
  if (!root) return err(state, 'fatal: ni ceci ni aucun de ses répertoires parents n\'est un dépôt git (.git)');

  const head = readHead(state, helpers, root);
  const headHash = resolveRef(state, helpers, root, 'HEAD');
  const commits = loadCommits(state, helpers, root);
  const headTree = headHash ? (commits[headHash]?.tree ?? {}) : {};
  const index = loadIndex(state, helpers, root);
  const worktree = walkWorktree(state, helpers, root);
  const cfg = loadRepoConfig(state, helpers, root);
  const mergeHead = readJson<{ hash: string; branch: string; conflicts: string[] } | null>(state, helpers, `${root}/.git/MERGE_HEAD`, null);

  switch (sub) {
    case 'status': {
      const lines: string[] = [];
      lines.push(head.branch ? `Sur la branche ${head.branch}` : `HEAD détaché sur ${headHash?.slice(0, 7)}`);
      if (!headHash) lines.push('\nAucun commit pour le moment');
      if (mergeHead) {
        const unresolved = mergeHead.conflicts.filter((f) => (worktree[f] ?? '').includes('<<<<<<<'));
        if (unresolved.length) {
          lines.push('\nChemins non fusionnés :\n  (résolvez les conflits puis lancez "git add <fichier>" et "git commit")');
          for (const f of unresolved) lines.push(`\tmodifié des deux côtés :\t${f}`);
        } else {
          lines.push('\nTous les conflits sont résolus mais vous êtes toujours en fusion.\n  (utilisez "git commit" pour conclure la fusion)');
        }
      }

      const staged: string[] = [];
      for (const k of Array.from(new Set([...Object.keys(headTree), ...Object.keys(index)])).sort()) {
        if (!(k in headTree) && k in index) staged.push(`\tnouveau fichier :\t${k}`);
        else if (k in headTree && !(k in index)) staged.push(`\tsupprimé :\t${k}`);
        else if (headTree[k] !== index[k]) staged.push(`\tmodifié :\t${k}`);
      }
      if (staged.length) {
        lines.push('\nModifications qui seront validées :\n  (utilisez "git restore --staged <fichier>..." pour désindexer)');
        lines.push(...staged);
      }

      const modified: string[] = [];
      const untracked: string[] = [];
      for (const k of Array.from(new Set([...Object.keys(index), ...Object.keys(worktree)])).sort()) {
        if (k in index && !(k in worktree)) modified.push(`\tsupprimé :\t${k}`);
        else if (k in index && worktree[k] !== index[k]) modified.push(`\tmodifié :\t${k}`);
        else if (!(k in index) && k in worktree) untracked.push(`\t${k}`);
      }
      if (modified.length) {
        lines.push('\nModifications qui ne seront pas validées :\n  (utilisez "git add <fichier>..." pour indexer)');
        lines.push(...modified);
      }
      if (untracked.length) {
        lines.push('\nFichiers non suivis :\n  (utilisez "git add <fichier>..." pour inclure dans ce qui sera validé)');
        lines.push(...untracked);
      }
      if (!staged.length && !modified.length && !untracked.length && !mergeHead) {
        lines.push('rien à valider, la copie de travail est propre');
      }
      return ok(state, lines.join('\n'));
    }

    case 'add': {
      const pos = args.filter((a) => !a.startsWith('-'));
      const allFlag = args.includes('-A') || args.includes('--all');
      if (!pos.length && !allFlag) return err(state, 'Rien n\'est spécifié, rien n\'est ajouté.');
      const nextIndex = { ...index };
      const targets = allFlag ? ['.'] : pos;
      const patterns = readGitignore(state, helpers, root);
      for (const t of targets) {
        const rel = relFromCwd(state, helpers, root, t);
        if (rel === null) return err(state, `fatal: ${t} est hors du dépôt`);
        if (rel === '.') {
          // Tout le working tree + suppressions
          for (const k of Object.keys(nextIndex)) {
            if (!(k in worktree)) delete nextIndex[k];
          }
          for (const [k, v] of Object.entries(worktree)) nextIndex[k] = v;
        } else {
          const abs = helpers.resolvePath(state, t);
          const entry = helpers.getEntry(state, abs);
          if (!entry) {
            if (rel in nextIndex) delete nextIndex[rel];
            else return err(state, `fatal: le chemin '${t}' ne correspond à aucun fichier`);
          } else if (entry.kind === 'file') {
            if (isIgnored(rel, patterns) && !args.includes('-f')) {
              return err(state, `Les chemins suivants sont ignorés par votre fichier .gitignore :\n${rel}`);
            }
            nextIndex[rel] = entry.content;
          } else {
            const prefix = rel + '/';
            for (const [k, v] of Object.entries(worktree)) {
              if (k.startsWith(prefix)) nextIndex[k] = v;
            }
          }
        }
      }
      return ok(saveIndex(state, helpers, root, nextIndex), '');
    }

    case 'rm': {
      const cached = args.includes('--cached');
      const pos = args.filter((a) => !a.startsWith('-'));
      if (!pos[0]) return err(state, 'git rm : fichier attendu');
      let s = state;
      const nextIndex = { ...index };
      for (const p of pos) {
        const rel = relFromCwd(s, helpers, root, p);
        if (!rel || !(rel in nextIndex)) return err(s, `fatal: le chemin '${p}' ne correspond à aucun fichier suivi`);
        delete nextIndex[rel];
        if (!cached) s = deleteVEntry(s, helpers, `${root}/${rel}`);
      }
      s = saveIndex(s, helpers, root, nextIndex);
      return ok(s, pos.map((p) => `rm '${p}'`).join('\n'));
    }

    case 'mv': {
      const pos = args.filter((a) => !a.startsWith('-'));
      if (pos.length < 2) return err(state, 'git mv : source et destination attendues');
      const srcRel = relFromCwd(state, helpers, root, pos[0]);
      const dstRel = relFromCwd(state, helpers, root, pos[1]);
      if (!srcRel || !dstRel || !(srcRel in worktree)) return err(state, `fatal: impossible de déplacer ${pos[0]}`);
      const content = worktree[srcRel];
      let s = deleteVEntry(state, helpers, `${root}/${srcRel}`);
      s = writeVFile(s, helpers, `${root}/${dstRel}`, content);
      const nextIndex = { ...index };
      delete nextIndex[srcRel];
      nextIndex[dstRel] = content;
      s = saveIndex(s, helpers, root, nextIndex);
      return ok(s, '');
    }

    case 'clean': {
      const force = args.includes('-f') || args.includes('-fd') || args.includes('--force');
      const dry = args.includes('-n') || args.includes('--dry-run');
      if (!force && !dry) return err(state, 'fatal: clean.requireForce vaut true ; passez -f pour supprimer ou -n pour simuler');
      const untracked = Object.keys(worktree).filter((k) => !(k in index));
      let s = state;
      const out: string[] = [];
      for (const k of untracked) {
        out.push(dry ? `Supprimerait ${k}` : `Suppression de ${k}`);
        if (!dry) s = deleteVEntry(s, helpers, `${root}/${k}`);
      }
      return ok(s, out.join('\n'));
    }

    case 'commit': {
      const amend = args.includes('--amend');
      const allFlag = args.includes('-a') || args.includes('-am');
      const mIdx = args.findIndex((a) => a === '-m' || a === '-am');
      let msg = mIdx >= 0 ? args[mIdx + 1] : undefined;

      if (mergeHead) {
        const unresolved = mergeHead.conflicts.filter((f) => (worktree[f] ?? '').includes('<<<<<<<'));
        if (unresolved.length) return err(state, `error: la fusion n'est pas possible car des conflits subsistent dans : ${unresolved.join(', ')}`);
        if (!msg) msg = `Merge branch '${mergeHead.branch}'`;
      }

      let nextIndex = { ...index };
      if (allFlag) {
        for (const k of Object.keys(nextIndex)) {
          if (k in worktree) nextIndex[k] = worktree[k];
          else delete nextIndex[k];
        }
      }

      if (!amend && !mergeHead && JSON.stringify(nextIndex) === JSON.stringify(headTree)) {
        return err(state, 'rien à valider, la copie de travail est propre');
      }
      if (amend && !headHash) return err(state, 'fatal: aucun commit à amender');
      if (!msg && amend) msg = commits[headHash!]?.message;
      if (!msg) return err(state, 'git commit : utilisez -m "<message>" pour décrire le commit');

      const parents = amend ? (commits[headHash!]?.parents ?? []) : mergeHead ? [headHash!, mergeHead.hash] : headHash ? [headHash] : [];
      let s = saveIndex(state, helpers, root, nextIndex);
      const res = makeCommit(s, helpers, root, nextIndex, parents, msg, cfg);
      s = res.state;
      if (mergeHead) s = deleteVEntry(s, helpers, `${root}/.git/MERGE_HEAD`);
      const branchLabel = head.branch ?? 'HEAD détaché';
      return ok(s, `[${branchLabel} ${res.commit.hash.slice(0, 7)}] ${msg}`);
    }

    case 'diff': {
      const staged = args.includes('--staged') || args.includes('--cached');
      const pos = args.filter((a) => !a.startsWith('-'));
      if (staged) return ok(state, formatTreeDiff(headTree, index, pos[0]));
      if (pos[0] && resolveRef(state, helpers, root, pos[0])) {
        const refHash = resolveRef(state, helpers, root, pos[0])!;
        return ok(state, formatTreeDiff(commits[refHash]?.tree ?? {}, worktree));
      }
      return ok(state, formatTreeDiff(index, worktree, pos[0]));
    }

    case 'log': {
      if (!headHash) return err(state, `fatal: votre branche actuelle '${head.branch ?? 'HEAD'}' ne contient encore aucun commit`);
      const oneline = args.includes('--oneline');
      const graph = args.includes('--graph');
      const stat = args.includes('--stat');
      const patch = args.includes('-p');
      const nArg = args.find((a) => /^-\d+$/.test(a));
      const limit = nArg ? Number(nArg.slice(1)) : 50;
      const dashIdx = args.indexOf('--');
      const fileFilter = dashIdx >= 0 ? args[dashIdx + 1] : undefined;

      const branches = listBranches(state, helpers, root);
      const tags = listTags(state, helpers, root);
      const refsFor = (h: string): string[] => {
        const list: string[] = [];
        if (h === headHash) list.push(head.branch ? `HEAD -> ${head.branch}` : 'HEAD');
        for (const [b, bh] of Object.entries(branches)) {
          if (bh === h && b !== head.branch) list.push(b);
        }
        for (const [t, th] of Object.entries(tags)) {
          if (th === h) list.push(`tag: ${t}`);
        }
        return list;
      };

      const order: GitCommit[] = [];
      const seen = new Set<string>();
      const queue = [headHash];
      while (queue.length && order.length < limit) {
        const h = queue.shift()!;
        if (seen.has(h) || !commits[h]) continue;
        seen.add(h);
        const c = commits[h];
        if (!fileFilter || c.tree[fileFilter] !== commits[c.parents[0] ?? '']?.tree[fileFilter]) {
          order.push(c);
        }
        for (const p of c.parents) queue.push(p);
      }

      const lines: string[] = [];
      for (const c of order) {
        const refs = refsFor(c.hash);
        const refBadge = refs.length ? ` (${refs.join(', ')})` : '';
        const prefix = graph ? (c.parents.length > 1 ? '*   ' : '* ') : '';
        if (oneline) {
          lines.push(`${prefix}${c.hash.slice(0, 7)}${refBadge} ${c.message}`);
        } else {
          lines.push(`${prefix}commit ${c.hash}${refBadge}`);
          if (c.parents.length > 1) lines.push(`Merge: ${c.parents.map((p) => p.slice(0, 7)).join(' ')}`);
          lines.push(`Author: ${c.author} <${c.email}>`);
          lines.push(`Date:   ${c.date}\n`);
          lines.push(`    ${c.message}\n`);
        }
        if (stat || patch) {
          const parentTree = c.parents[0] ? (commits[c.parents[0]]?.tree ?? {}) : {};
          const d = formatTreeDiff(parentTree, c.tree);
          if (stat) {
            const changed = Object.keys(c.tree).filter((k) => c.tree[k] !== parentTree[k]);
            lines.push(` ${changed.join(', ')} | ${changed.length} fichier(s) modifié(s)\n`);
          }
          if (patch && d) lines.push(d + '\n');
        }
      }
      return ok(state, lines.join('\n').trimEnd());
    }

    case 'show': {
      const ref = args[0] || 'HEAD';
      const tagMeta = readJson<Record<string, GitTagMeta>>(state, helpers, `${root}/.git/objects/tags.json`, {})[ref];
      const target = resolveRef(state, helpers, root, ref);
      if (!target || !commits[target]) return err(state, `fatal: objet ambigu '${ref}' : révision inconnue`);
      const c = commits[target];
      const out: string[] = [];
      if (tagMeta?.annotated) {
        out.push(`tag ${ref}\nTagger: ${tagMeta.tagger ?? cfg.userName}\n\n${tagMeta.message ?? ''}\n`);
      }
      out.push(`commit ${c.hash}\nAuthor: ${c.author} <${c.email}>\nDate:   ${c.date}\n\n    ${c.message}\n`);
      const pTree = c.parents[0] ? (commits[c.parents[0]]?.tree ?? {}) : {};
      const diff = formatTreeDiff(pTree, c.tree);
      if (diff) out.push(diff);
      return ok(state, out.join('\n'));
    }

    case 'blame': {
      const target = args.find((a) => !a.startsWith('-'));
      if (!target) return err(state, 'git blame : nom de fichier attendu');
      const rel = relFromCwd(state, helpers, root, target);
      if (!rel || !(rel in worktree)) return err(state, `fatal: fichier introuvable ${target}`);
      const content = worktree[rel].split('\n');
      const hash = headHash ? headHash.slice(0, 8) : '00000000';
      const author = headHash ? commits[headHash]?.author ?? cfg.userName : 'Non commité';
      return ok(state, content.map((l, i) => `${hash} (${author.padEnd(14)} ${String(i + 1).padStart(2)}) ${l}`).join('\n'));
    }

    case 'branch': {
      const branches = listBranches(state, helpers, root);
      if (args.includes('-M') || args.includes('-m')) {
        const newName = args.filter((a) => !a.startsWith('-')).pop();
        if (!newName) return err(state, 'git branch -M : nom de branche attendu');
        if (!head.branch) return err(state, 'fatal: HEAD est détaché');
        let s = state;
        if (headHash) {
          s = deleteVEntry(s, helpers, `${root}/.git/refs/heads/${head.branch}`);
          s = writeVFile(s, helpers, `${root}/.git/refs/heads/${newName}`, headHash + '\n');
        }
        s = writeVFile(s, helpers, `${root}/.git/HEAD`, `ref: refs/heads/${newName}\n`);
        return ok(s, '');
      }
      if (args.includes('-d') || args.includes('-D')) {
        const force = args.includes('-D');
        const target = args.find((a) => !a.startsWith('-'));
        if (!target) return err(state, 'git branch -d : nom de branche attendu');
        if (target === head.branch) return err(state, `error: Impossible de supprimer la branche '${target}' extraite`);
        if (!branches[target]) return err(state, `error: branche '${target}' introuvable`);
        if (!force && headHash && !isAncestor(commits, branches[target], headHash)) {
          return err(state, `error: La branche '${target}' n'est pas totalement fusionnée. Utilisez -D pour forcer.`);
        }
        const s = deleteVEntry(state, helpers, `${root}/.git/refs/heads/${target}`);
        return ok(s, `Branche ${target} supprimée (était ${branches[target].slice(0, 7)}).`);
      }
      const pos = args.filter((a) => !a.startsWith('-'));
      if (!pos.length || args.includes('-a') || args.includes('--list')) {
        const out = Object.keys(branches)
          .sort()
          .map((b) => (b === head.branch ? `* ${b}` : `  ${b}`));
        if (args.includes('-a')) {
          const remotes = readJson<Record<string, GitRemoteState>>(state, helpers, `${root}/.git/objects/remotes.json`, {});
          for (const [rn, r] of Object.entries(remotes)) {
            for (const rb of Object.keys(r.branches)) out.push(`  remotes/${rn}/${rb}`);
          }
        }
        return ok(state, out.join('\n'));
      }
      if (!headHash) return err(state, 'fatal: impossible de créer une branche sans commit initial');
      const newB = pos[0];
      if (branches[newB]) return err(state, `fatal: une branche nommée '${newB}' existe déjà`);
      const s = writeVFile(state, helpers, `${root}/.git/refs/heads/${newB}`, headHash + '\n');
      return ok(s, '');
    }

    case 'checkout':
    case 'switch': {
      // git checkout -- <file>
      const dashIdx = args.indexOf('--');
      if (sub === 'checkout' && dashIdx >= 0 && args[dashIdx + 1]) {
        const rel = relFromCwd(state, helpers, root, args[dashIdx + 1]);
        if (!rel || !(rel in index)) return err(state, `error: pathspec '${args[dashIdx + 1]}' ne correspond à aucun fichier`);
        return ok(writeVFile(state, helpers, `${root}/${rel}`, index[rel]), '');
      }

      const create = args.includes('-b') || args.includes('-c');
      const pos = args.filter((a) => !a.startsWith('-'));
      const target = pos[0];
      if (!target) return err(state, `git ${sub} : nom de branche attendu`);
      const branches = listBranches(state, helpers, root);

      if (create) {
        if (branches[target]) return err(state, `fatal: une branche nommée '${target}' existe déjà`);
        if (!headHash) return err(state, 'fatal: aucun commit initial');
        let s = writeVFile(state, helpers, `${root}/.git/refs/heads/${target}`, headHash + '\n');
        s = writeVFile(s, helpers, `${root}/.git/HEAD`, `ref: refs/heads/${target}\n`);
        return ok(s, `Basculement sur la nouvelle branche '${target}'`);
      }

      if (branches[target]) {
        const targetHash = branches[target];
        const targetTree = commits[targetHash]?.tree ?? {};
        let s = writeVFile(state, helpers, `${root}/.git/HEAD`, `ref: refs/heads/${target}\n`);
        s = saveIndex(s, helpers, root, targetTree);
        s = syncWorktreeToTree(s, helpers, root, targetTree, headTree);
        return ok(s, `Basculement sur la branche '${target}'`);
      }

      const resolved = resolveRef(state, helpers, root, target);
      if (resolved && commits[resolved]) {
        const targetTree = commits[resolved].tree;
        let s = writeVFile(state, helpers, `${root}/.git/HEAD`, resolved + '\n');
        s = saveIndex(s, helpers, root, targetTree);
        s = syncWorktreeToTree(s, helpers, root, targetTree, headTree);
        return ok(s, `Note : basculement sur '${target}' (HEAD détaché sur ${resolved.slice(0, 7)})`);
      }
      return err(state, `error: pathspec '${target}' ne correspond à aucun fichier ni branche connu de git`);
    }

    case 'restore': {
      const staged = args.includes('--staged');
      const pos = args.filter((a) => !a.startsWith('-'));
      if (!pos[0]) return err(state, 'git restore : fichier attendu');
      let s = state;
      const nextIndex = { ...index };
      for (const p of pos) {
        const rel = relFromCwd(s, helpers, root, p);
        if (!rel) return err(s, `error: chemin invalide ${p}`);
        if (staged) {
          if (rel in headTree) nextIndex[rel] = headTree[rel];
          else delete nextIndex[rel];
        } else {
          if (!(rel in index)) return err(s, `error: '${p}' n'est pas suivi`);
          s = writeVFile(s, helpers, `${root}/${rel}`, index[rel]);
        }
      }
      if (staged) s = saveIndex(s, helpers, root, nextIndex);
      return ok(s, '');
    }

    case 'merge': {
      if (args.includes('--abort')) {
        if (!mergeHead) return err(state, 'fatal: Il n\'y a pas de fusion à annuler (MERGE_HEAD manquant)');
        let s = deleteVEntry(state, helpers, `${root}/.git/MERGE_HEAD`);
        s = saveIndex(s, helpers, root, headTree);
        s = syncWorktreeToTree(s, helpers, root, headTree, worktree);
        return ok(s, 'Fusion annulée.');
      }
      const noFf = args.includes('--no-ff');
      const ffOnly = args.includes('--ff-only');
      const squash = args.includes('--squash');
      const target = args.find((a) => !a.startsWith('-'));
      if (!target) return err(state, 'git merge : nom de branche attendu');
      const otherHash = resolveRef(state, helpers, root, target);
      if (!otherHash || !commits[otherHash]) return err(state, `merge: ${target} - rien à fusionner`);
      if (!headHash) return err(state, 'fatal: aucun commit sur la branche courante');
      if (otherHash === headHash || isAncestor(commits, otherHash, headHash)) return ok(state, 'Déjà à jour.');

      // Fast-forward possible si headHash est ancêtre de otherHash
      const canFF = isAncestor(commits, headHash, otherHash);
      if (canFF && !noFf && !squash) {
        const targetTree = commits[otherHash].tree;
        let s = head.refPath
          ? writeVFile(state, helpers, `${root}/.git/${head.refPath}`, otherHash + '\n')
          : writeVFile(state, helpers, `${root}/.git/HEAD`, otherHash + '\n');
        s = saveIndex(s, helpers, root, targetTree);
        s = syncWorktreeToTree(s, helpers, root, targetTree, headTree);
        return ok(s, `Mise à jour ${headHash.slice(0, 7)}..${otherHash.slice(0, 7)}\nFast-forward`);
      }
      if (ffOnly && !canFF) return err(state, 'fatal: Avance rapide impossible, abandon.');

      // Fusion à 3 voies (3-way merge)
      const baseHash = findMergeBase(commits, headHash, otherHash);
      const baseTree = baseHash ? (commits[baseHash]?.tree ?? {}) : {};
      const otherTree = commits[otherHash].tree;
      const mergedTree: Record<string, string> = {};
      const conflicts: string[] = [];
      const allKeys = Array.from(new Set([...Object.keys(baseTree), ...Object.keys(headTree), ...Object.keys(otherTree)])).sort();

      for (const k of allKeys) {
        const b = baseTree[k];
        const o = headTree[k];
        const t = otherTree[k];
        if (o === t) {
          if (o !== undefined) mergedTree[k] = o;
        } else if (o === b) {
          if (t !== undefined) mergedTree[k] = t;
        } else if (t === b) {
          if (o !== undefined) mergedTree[k] = o;
        } else {
          conflicts.push(k);
          mergedTree[k] = `<<<<<<< HEAD\n${(o ?? '').trimEnd()}\n=======\n${(t ?? '').trimEnd()}\n>>>>>>> ${target}\n`;
        }
      }

      let s = saveIndex(state, helpers, root, mergedTree);
      s = syncWorktreeToTree(s, helpers, root, mergedTree, headTree);

      if (conflicts.length) {
        s = writeVFile(s, helpers, `${root}/.git/MERGE_HEAD`, JSON.stringify({ hash: otherHash, branch: target, conflicts }));
        return err(
          s,
          conflicts.map((f) => `CONFLIT (contenu) : Conflit de fusion dans ${f}`).join('\n') +
            '\nLa fusion automatique a échoué ; réglez les conflits puis validez le résultat.',
        );
      }

      if (squash) {
        return ok(s, `Commit écrasé -- non mis à jour sur HEAD\nFusion écrasée réussie ; prête pour 'git commit -m "..."'`);
      }

      const res = makeCommit(s, helpers, root, mergedTree, [headHash, otherHash], `Merge branch '${target}' into ${head.branch ?? 'HEAD'}`, cfg);
      return ok(res.state, `Fusion réalisée par stratégie 'ort'.\n[${head.branch ?? 'HEAD'} ${res.commit.hash.slice(0, 7)}] Merge branch '${target}'`);
    }

    case 'rebase': {
      const target = args.find((a) => !a.startsWith('-'));
      if (!target) return err(state, 'git rebase : branche cible attendue');
      const targetHash = resolveRef(state, helpers, root, target);
      if (!targetHash || !commits[targetHash]) return err(state, `fatal: upstream invalide '${target}'`);
      if (!headHash) return err(state, 'fatal: aucun commit courant');
      if (isAncestor(commits, targetHash, headHash)) return ok(state, `La branche courante ${head.branch ?? 'HEAD'} est à jour.`);

      // Collecte des commits propres à la branche courante depuis l'ancêtre commun
      const base = findMergeBase(commits, headHash, targetHash);
      const toReplay: GitCommit[] = [];
      let cur: string | undefined = headHash;
      while (cur && cur !== base) {
        const c: GitCommit | undefined = commits[cur];
        if (!c) break;
        toReplay.unshift(c);
        cur = c.parents[0];
      }

      let s = head.refPath
        ? writeVFile(state, helpers, `${root}/.git/${head.refPath}`, targetHash + '\n')
        : writeVFile(state, helpers, `${root}/.git/HEAD`, targetHash + '\n');
      let curHash = targetHash;
      let curTree = { ...(commits[targetHash]?.tree ?? {}) };

      for (const c of toReplay) {
        const pTree = c.parents[0] ? (commits[c.parents[0]]?.tree ?? {}) : {};
        for (const [k, v] of Object.entries(c.tree)) {
          if (pTree[k] !== v) curTree[k] = v;
        }
        for (const k of Object.keys(pTree)) {
          if (!(k in c.tree)) delete curTree[k];
        }
        const made = makeCommit(s, helpers, root, curTree, [curHash], c.message, cfg);
        s = made.state;
        curHash = made.commit.hash;
      }
      s = saveIndex(s, helpers, root, curTree);
      s = syncWorktreeToTree(s, helpers, root, curTree, headTree);
      return ok(s, `Rembobinage de HEAD pour rejouer votre travail par-dessus...\nRebasage de ${toReplay.length} commit(s) sur ${target} terminé avec succès.`);
    }

    case 'reset': {
      const mode = args.includes('--soft') ? 'soft' : args.includes('--hard') ? 'hard' : 'mixed';
      const pos = args.filter((a) => !a.startsWith('-'));
      // git reset HEAD <file>
      if (pos.length >= 2 && pos[0] === 'HEAD') {
        const nextIndex = { ...index };
        for (const p of pos.slice(1)) {
          const rel = relFromCwd(state, helpers, root, p);
          if (!rel) continue;
          if (rel in headTree) nextIndex[rel] = headTree[rel];
          else delete nextIndex[rel];
        }
        return ok(saveIndex(state, helpers, root, nextIndex), '');
      }
      const ref = pos[0] || 'HEAD';
      const targetHash = resolveRef(state, helpers, root, ref);
      if (!targetHash || !commits[targetHash]) return err(state, `fatal: révision ambiguë '${ref}'`);
      const targetTree = commits[targetHash].tree;
      let s = head.refPath
        ? writeVFile(state, helpers, `${root}/.git/${head.refPath}`, targetHash + '\n')
        : writeVFile(state, helpers, `${root}/.git/HEAD`, targetHash + '\n');
      if (mode === 'mixed' || mode === 'hard') s = saveIndex(s, helpers, root, targetTree);
      if (mode === 'hard') {
        s = syncWorktreeToTree(s, helpers, root, targetTree, worktree);
        return ok(s, `HEAD est maintenant à ${targetHash.slice(0, 7)} ${commits[targetHash].message}`);
      }
      return ok(s, '');
    }

    case 'revert': {
      const ref = args.find((a) => !a.startsWith('-'));
      if (!ref) return err(state, 'git revert : commit attendu');
      const targetHash = resolveRef(state, helpers, root, ref);
      if (!targetHash || !commits[targetHash]) return err(state, `fatal: mauvaise révision '${ref}'`);
      if (!headHash) return err(state, 'fatal: aucun commit courant');
      const targetCommit = commits[targetHash];
      const pTree = targetCommit.parents[0] ? (commits[targetCommit.parents[0]]?.tree ?? {}) : {};
      const nextTree = { ...headTree };
      for (const k of Array.from(new Set([...Object.keys(pTree), ...Object.keys(targetCommit.tree)]))) {
        if (pTree[k] !== targetCommit.tree[k]) {
          if (pTree[k] === undefined) delete nextTree[k];
          else nextTree[k] = pTree[k];
        }
      }
      let s = saveIndex(state, helpers, root, nextTree);
      s = syncWorktreeToTree(s, helpers, root, nextTree, headTree);
      const made = makeCommit(s, helpers, root, nextTree, [headHash], `Revert "${targetCommit.message}"`, cfg);
      return ok(made.state, `[${head.branch ?? 'HEAD'} ${made.commit.hash.slice(0, 7)}] Revert "${targetCommit.message}"`);
    }

    case 'tag': {
      const tags = listTags(state, helpers, root);
      if (args.includes('-d')) {
        const name = args.find((a) => !a.startsWith('-'));
        if (!name || !tags[name]) return err(state, `error: étiquette '${name}' introuvable`);
        return ok(deleteVEntry(state, helpers, `${root}/.git/refs/tags/${name}`), `Étiquette '${name}' supprimée`);
      }
      const annotated = args.includes('-a');
      const mIdx = args.indexOf('-m');
      const msg = mIdx >= 0 ? args[mIdx + 1] : undefined;
      const skip = new Set<number>();
      if (mIdx >= 0) { skip.add(mIdx); skip.add(mIdx + 1); }
      const pos = args.filter((a, i) => !skip.has(i) && !a.startsWith('-'));
      if (!pos.length) return ok(state, Object.keys(tags).sort().join('\n'));
      const tagName = pos[0];
      const target = pos[1] ? resolveRef(state, helpers, root, pos[1]) : headHash;
      if (!target) return err(state, 'fatal: impossible de créer une étiquette sans commit');
      if (annotated && !msg) return err(state, 'git tag -a : message attendu avec -m');
      let s = writeVFile(state, helpers, `${root}/.git/refs/tags/${tagName}`, target + '\n');
      const tagsMeta = readJson<Record<string, GitTagMeta>>(s, helpers, `${root}/.git/objects/tags.json`, {});
      tagsMeta[tagName] = { target, annotated, message: msg, tagger: cfg.userName };
      s = writeVFile(s, helpers, `${root}/.git/objects/tags.json`, JSON.stringify(tagsMeta, null, 2));
      return ok(s, '');
    }

    case 'stash': {
      const stashes = readJson<GitStashEntry[]>(state, helpers, `${root}/.git/stash.json`, []);
      const act = args[0] || 'push';
      if (act === 'list') {
        return ok(state, stashes.map((st, i) => `stash@{${i}}: WIP on ${st.branch}: ${st.message}`).join('\n'));
      }
      if (act === 'push' || act === 'save') {
        if (JSON.stringify(worktree) === JSON.stringify(headTree) && JSON.stringify(index) === JSON.stringify(headTree)) {
          return ok(state, 'Aucune modification locale à remiser');
        }
        const mIdx = args.indexOf('-m');
        const msg = mIdx >= 0 && args[mIdx + 1] ? args[mIdx + 1] : (headHash ? commits[headHash]?.message ?? 'WIP' : 'WIP');
        stashes.unshift({ message: msg, branch: head.branch ?? 'HEAD', files: { ...worktree }, index: { ...index } });
        let s = writeVFile(state, helpers, `${root}/.git/stash.json`, JSON.stringify(stashes, null, 2));
        s = saveIndex(s, helpers, root, headTree);
        s = syncWorktreeToTree(s, helpers, root, headTree, worktree);
        return ok(s, `Copie de travail et index sauvegardés dans WIP on ${head.branch ?? 'HEAD'}: ${msg}`);
      }
      if (act === 'pop' || act === 'apply') {
        if (!stashes.length) return err(state, 'error: Aucune entrée de remise (stash) trouvée.');
        const entry = act === 'pop' ? stashes.shift()! : stashes[0];
        let s = writeVFile(state, helpers, `${root}/.git/stash.json`, JSON.stringify(stashes, null, 2));
        s = saveIndex(s, helpers, root, entry.index);
        s = syncWorktreeToTree(s, helpers, root, entry.files, worktree);
        return ok(s, act === 'pop' ? 'stash@{0} supprimé et réappliqué.' : 'stash@{0} réappliqué.');
      }
      if (act === 'drop') {
        if (!stashes.length) return err(state, 'error: Aucune entrée de remise trouvée.');
        stashes.shift();
        return ok(writeVFile(state, helpers, `${root}/.git/stash.json`, JSON.stringify(stashes, null, 2)), 'stash@{0} supprimé.');
      }
      return err(state, `git stash : sous-commande inconnue '${act}'`);
    }

    case 'remote': {
      if (!args.length || args[0] === '-v') {
        const lines: string[] = [];
        for (const [rn, ru] of Object.entries(cfg.remotes)) {
          if (args[0] === '-v') {
            lines.push(`${rn}\t${ru} (fetch)`);
            lines.push(`${rn}\t${ru} (push)`);
          } else lines.push(rn);
        }
        return ok(state, lines.join('\n'));
      }
      if (args[0] === 'add') {
        const [, name, url] = args;
        if (!name || !url) return err(state, 'usage: git remote add <nom> <url>');
        if (cfg.remotes[name]) return err(state, `error: le dépôt distant ${name} existe déjà.`);
        cfg.remotes[name] = url;
        let s = saveRepoConfig(state, helpers, root, cfg);
        const remotes = readJson<Record<string, GitRemoteState>>(s, helpers, `${root}/.git/objects/remotes.json`, {});
        if (!remotes[name]) {
          remotes[name] = { url, branches: {}, commits: {}, tags: {} };
          s = writeVFile(s, helpers, `${root}/.git/objects/remotes.json`, JSON.stringify(remotes, null, 2));
        }
        return ok(s, '');
      }
      if (args[0] === 'remove' || args[0] === 'rm') {
        const name = args[1];
        if (!name || !cfg.remotes[name]) return err(state, `error: dépôt distant inconnu : ${name}`);
        delete cfg.remotes[name];
        return ok(saveRepoConfig(state, helpers, root, cfg), '');
      }
      return err(state, `git remote : sous-commande inconnue '${args[0]}'`);
    }

    case 'fetch': {
      const remoteName = args.find((a) => !a.startsWith('-')) || 'origin';
      if (!cfg.remotes[remoteName]) return err(state, `fatal: '${remoteName}' ne semble pas être un dépôt git`);
      const remotes = readJson<Record<string, GitRemoteState>>(state, helpers, `${root}/.git/objects/remotes.json`, {});
      const rem = remotes[remoteName] ?? seedRemoteFromUrl(cfg.remotes[remoteName], state.user);
      let s = state;
      const mergedCommits = { ...commits, ...rem.commits };
      s = writeVFile(s, helpers, `${root}/.git/objects/commits.json`, JSON.stringify(mergedCommits, null, 2));
      for (const [rb, rh] of Object.entries(rem.branches)) {
        s = writeVFile(s, helpers, `${root}/.git/refs/remotes/${remoteName}/${rb}`, rh + '\n');
      }
      return ok(s, `Depuis ${cfg.remotes[remoteName]}\n * récupération des références de ${remoteName} terminée.`);
    }

    case 'push': {
      const pos = args.filter((a) => !a.startsWith('-'));
      const remoteName = pos[0] || 'origin';
      const branchName = pos[1] || head.branch;
      const pushTags = args.includes('--tags');
      if (!cfg.remotes[remoteName]) return err(state, `fatal: '${remoteName}' ne semble pas être un dépôt git`);
      if (!branchName && !pushTags) return err(state, 'fatal: aucune branche à pousser');
      const remotes = readJson<Record<string, GitRemoteState>>(state, helpers, `${root}/.git/objects/remotes.json`, {});
      const rem: GitRemoteState = remotes[remoteName] ?? { url: cfg.remotes[remoteName], branches: {}, commits: {}, tags: {} };
      let s = state;
      if (branchName) {
        const bHash = resolveRef(s, helpers, root, branchName);
        if (!bHash) return err(s, `error: src refspec ${branchName} ne correspond à aucune référence`);
        rem.branches[branchName] = bHash;
        rem.commits = { ...rem.commits, ...commits };
        s = writeVFile(s, helpers, `${root}/.git/refs/remotes/${remoteName}/${branchName}`, bHash + '\n');
      }
      if (pushTags) {
        const tags = listTags(s, helpers, root);
        const tagsMeta = readJson<Record<string, GitTagMeta>>(s, helpers, `${root}/.git/objects/tags.json`, {});
        for (const [t, th] of Object.entries(tags)) rem.tags[t] = tagsMeta[t] ?? { target: th, annotated: false };
      }
      remotes[remoteName] = rem;
      s = writeVFile(s, helpers, `${root}/.git/objects/remotes.json`, JSON.stringify(remotes, null, 2));
      const trackMsg = args.includes('-u') || args.includes('--set-upstream') ? `\nLa branche '${branchName}' est paramétrée pour suivre '${remoteName}/${branchName}'.` : '';
      return ok(s, `Vers ${cfg.remotes[remoteName]}\n * [new/updated] ${branchName ?? 'tags'} -> ${branchName ?? 'tags'}${trackMsg}`);
    }

    case 'pull': {
      const useRebase = args.includes('--rebase');
      const pos = args.filter((a) => !a.startsWith('-'));
      const remoteName = pos[0] || 'origin';
      const branchName = pos[1] || head.branch || 'main';
      const fetched = runGit(state, ['fetch', remoteName], helpers);
      if (fetched.error) return fetched;
      const mergeOrRebase = useRebase ? ['rebase', `${remoteName}/${branchName}`] : ['merge', `${remoteName}/${branchName}`];
      return runGit(fetched.state, mergeOrRebase, helpers);
    }

    case 'archive': {
      const oIdx = args.indexOf('-o');
      const ref = args.find((a) => !a.startsWith('-') && (!oIdx || a !== args[oIdx + 1])) || 'HEAD';
      const targetHash = resolveRef(state, helpers, root, ref);
      if (!targetHash || !commits[targetHash]) return err(state, `fatal: nom de référence invalide : ${ref}`);
      const outName = oIdx >= 0 && args[oIdx + 1] ? args[oIdx + 1] : `archive-${ref}.tar.gz`;
      const absOut = helpers.resolvePath(state, outName);
      const s = writeVFile(state, helpers, absOut, `ARCHIVE(${targetHash}):${Object.keys(commits[targetHash].tree).join(',')}`);
      return ok(s, '');
    }

    default:
      return err(state, `git: '${sub}' n'est pas une commande git. Voir 'git --help'.`);
  }
}
