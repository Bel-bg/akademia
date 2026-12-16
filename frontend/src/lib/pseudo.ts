/**
 * Mini-interpréteur du pseudo-code utilisé par le module « initiation-algorithme » (1ʳᵉ année IG) :
 * SI/ALORS/SINON/FINSI, POUR/DE/À/FAIRE/FINPOUR, TANT QUE/FAIRE/FINTANTQUE, RÉPÉTER/JUSQU'À,
 * FONCTION/PROCEDURE, RETOURNER, Lire/Ecrire, tableaux 1-indexés, DIV/MOD/ET/OU/NON.
 * Exécute réellement le code tapé par l'élève (pas une simple revue par motif), avec une trace
 * ligne par ligne pour donner un vrai « terminal » d'exécution.
 */

export type PseudoVal = number | string | boolean | PseudoVal[];

export class PseudoError extends Error {}

// ---------------------------------------------------------------- lexer
interface Tok { k: 'num' | 'str' | 'word' | 'punct' | 'eof'; v: string; line: number }

const deaccent = (s: string): string => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
const isWordStart = (c: string) => /[A-Za-zÀ-ÖØ-öø-ÿ_]/.test(c);
const isWordChar = (c: string) => /[A-Za-zÀ-ÖØ-öø-ÿ_0-9]/.test(c);

function tokenize(src: string): Tok[] {
  const toks: Tok[] = [];
  let i = 0; let line = 1;
  const n = src.length;
  while (i < n) {
    const c = src[i];
    if (c === '\n') { line++; i++; continue; }
    if (/\s/.test(c)) { i++; continue; }
    if (c === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; continue; }
    if ((c === '#' || c === ';') && (toks.length === 0 || toks[toks.length - 1].line < line)) { while (i < n && src[i] !== '\n') i++; continue; }
    if (c === '"' || c === "'") {
      const q = c; let j = i + 1; let s = '';
      while (j < n && src[j] !== q) { s += src[j]; j++; }
      toks.push({ k: 'str', v: s, line }); i = j + 1; continue;
    }
    if (/[0-9]/.test(c)) {
      let j = i; while (j < n && /[0-9]/.test(src[j])) j++;
      if (src[j] === '.' && /[0-9]/.test(src[j + 1] ?? '')) { j++; while (j < n && /[0-9]/.test(src[j])) j++; }
      toks.push({ k: 'num', v: src.slice(i, j), line }); i = j; continue;
    }
    if (isWordStart(c)) {
      let j = i; while (j < n && isWordChar(src[j])) j++;
      let word = src.slice(i, j);
      i = j;
      // JUSQU'À : fusionne l'apostrophe et le mot suivant en un seul token "JUSQUA"
      if (deaccent(word) === 'JUSQU' && (src[i] === "'" || src[i] === '’')) {
        i++;
        let k = i; while (k < n && isWordChar(src[k])) k++;
        word += src.slice(i, k);
        i = k;
      }
      toks.push({ k: 'word', v: word, line }); continue;
    }
    if (c === '←') { toks.push({ k: 'punct', v: '←', line }); i++; continue; }
    if (c === '<' && src[i + 1] === '-') { toks.push({ k: 'punct', v: '←', line }); i += 2; continue; }
    if (c === '<' && src[i + 1] === '=') { toks.push({ k: 'punct', v: '<=', line }); i += 2; continue; }
    if (c === '<' && src[i + 1] === '>') { toks.push({ k: 'punct', v: '<>', line }); i += 2; continue; }
    if (c === '>' && src[i + 1] === '=') { toks.push({ k: 'punct', v: '>=', line }); i += 2; continue; }
    if ('()[],:+-*/=<>'.includes(c)) { toks.push({ k: 'punct', v: c, line }); i++; continue; }
    i++; // caractère inconnu : ignoré
  }
  toks.push({ k: 'eof', v: '', line });
  return toks;
}

// ---------------------------------------------------------------- AST
type Expr =
  | { t: 'num'; v: number } | { t: 'str'; v: string } | { t: 'bool'; v: boolean }
  | { t: 'var'; name: string } | { t: 'index'; name: string; idx: Expr }
  | { t: 'call'; name: string; args: Expr[] }
  | { t: 'un'; op: string; e: Expr }
  | { t: 'bin'; op: string; a: Expr; b: Expr };
type Target = { name: string; idx: Expr | null };
type Stmt =
  | { t: 'assign'; target: Target; expr: Expr; line: number }
  | { t: 'if'; cond: Expr; then: Stmt[]; else: Stmt[]; line: number }
  | { t: 'for'; v: string; from: Expr; to: Expr; body: Stmt[]; line: number }
  | { t: 'while'; cond: Expr; body: Stmt[]; line: number }
  | { t: 'repeat'; body: Stmt[]; cond: Expr; line: number }
  | { t: 'return'; expr: Expr; line: number }
  | { t: 'call'; name: string; args: Expr[]; line: number };
interface FuncDef { name: string; params: string[]; body: Stmt[]; isProc: boolean }
interface Program { main: Stmt[]; functions: Map<string, FuncDef> }


/** Analyse le pseudo-code source en programme exécutable (statements + fonctions déclarées). */
export function parseProgram(source: string): Program {
  const toks = tokenize(source);
  return parseProgramReal(toks);
}

function parseProgramReal(toks: Tok[]): Program {
  let p = 0;
  const peek = (o = 0) => toks[Math.min(p + o, toks.length - 1)];
  const isWord = (tok: Tok, ...alts: string[]) => tok.k === 'word' && alts.includes(deaccent(tok.v));
  const atWord = (...alts: string[]) => isWord(peek(), ...alts);
  const next = () => toks[p++];
  const expectWord = (...alts: string[]): Tok => { const t = peek(); if (!isWord(t, ...alts)) throw new PseudoError(`attendu ${alts.join('/')} , trouvé « ${t.v || 'fin du texte'} » (ligne ${t.line})`); return next(); };
  const expectPunct = (v: string): Tok => { const t = peek(); if (t.k !== 'punct' || t.v !== v) throw new PseudoError(`attendu « ${v} » , trouvé « ${t.v || 'fin du texte'} » (ligne ${t.line})`); return next(); };

  function parseExpr(): Expr { return parseOr(); }
  function parseOr(): Expr { let e = parseAnd(); while (atWord('OU')) { next(); e = { t: 'bin', op: 'OU', a: e, b: parseAnd() }; } return e; }
  function parseAnd(): Expr { let e = parseNotE(); while (atWord('ET')) { next(); e = { t: 'bin', op: 'ET', a: e, b: parseNotE() }; } return e; }
  function parseNotE(): Expr { if (atWord('NON')) { next(); return { t: 'un', op: 'NON', e: parseNotE() }; } return parseCmp(); }
  function parseCmp(): Expr {
    const a = parseAdd();
    const t = peek();
    const ops = ['=', '<>', '<', '>', '<=', '>='];
    if (t.k === 'punct' && ops.includes(t.v)) { next(); return { t: 'bin', op: t.v, a, b: parseAdd() }; }
    return a;
  }
  function parseAdd(): Expr {
    let e = parseMul();
    for (;;) { const t = peek(); if (t.k === 'punct' && (t.v === '+' || t.v === '-')) { next(); e = { t: 'bin', op: t.v, a: e, b: parseMul() }; } else break; }
    return e;
  }
  function parseMul(): Expr {
    let e = parseUnary();
    for (;;) {
      const t = peek();
      if (t.k === 'punct' && (t.v === '*' || t.v === '/')) { next(); e = { t: 'bin', op: t.v, a: e, b: parseUnary() }; }
      else if (atWord('DIV', 'MOD')) { const op = deaccent(next().v); e = { t: 'bin', op, a: e, b: parseUnary() }; }
      else break;
    }
    return e;
  }
  function parseUnary(): Expr {
    const t = peek();
    if (t.k === 'punct' && t.v === '-') { next(); return { t: 'un', op: '-', e: parseUnary() }; }
    return parsePrimary();
  }
  function parsePrimary(): Expr {
    const t = next();
    if (t.k === 'num') return { t: 'num', v: parseFloat(t.v) };
    if (t.k === 'str') return { t: 'str', v: t.v };
    if (t.k === 'punct' && t.v === '(') { const e = parseExpr(); expectPunct(')'); return e; }
    if (t.k === 'word') {
      const d = deaccent(t.v);
      if (d === 'VRAI') return { t: 'bool', v: true };
      if (d === 'FAUX') return { t: 'bool', v: false };
      if (peek().k === 'punct' && peek().v === '[') { next(); const idx = parseExpr(); expectPunct(']'); return { t: 'index', name: t.v, idx }; }
      if (peek().k === 'punct' && peek().v === '(') {
        next();
        const args: Expr[] = [];
        if (!(peek().k === 'punct' && peek().v === ')')) { args.push(parseExpr()); while (peek().k === 'punct' && peek().v === ',') { next(); args.push(parseExpr()); } }
        expectPunct(')');
        return { t: 'call', name: t.v, args };
      }
      return { t: 'var', name: t.v };
    }
    throw new PseudoError(`expression attendue près de « ${t.v || 'fin du texte'} » (ligne ${t.line})`);
  }

  function parseBlock(stop: string[]): Stmt[] {
    const stmts: Stmt[] = [];
    while (peek().k !== 'eof' && !atWord(...stop)) stmts.push(parseStatement());
    return stmts;
  }
  function parseIf(): Stmt {
    const line = next().line;
    const cond = parseExpr();
    expectWord('ALORS');
    const thenS = parseBlock(['SINON', 'FINSI']);
    let elseS: Stmt[] = [];
    if (atWord('SINON')) { next(); elseS = parseBlock(['FINSI']); }
    expectWord('FINSI');
    return { t: 'if', cond, then: thenS, else: elseS, line };
  }
  function parseFor(): Stmt {
    const line = next().line;
    const v = next().v;
    expectWord('DE');
    const from = parseExpr();
    expectWord('A');
    const to = parseExpr();
    expectWord('FAIRE');
    const body = parseBlock(['FINPOUR']);
    expectWord('FINPOUR');
    return { t: 'for', v, from, to, body, line };
  }
  function parseWhile(line: number): Stmt {
    const cond = parseExpr();
    expectWord('FAIRE');
    const body = parseBlock(['FINTANTQUE']);
    expectWord('FINTANTQUE');
    return { t: 'while', cond, body, line };
  }
  function parseRepeat(): Stmt {
    const line = next().line;
    const body = parseBlock(['JUSQUA']);
    expectWord('JUSQUA');
    const cond = parseExpr();
    return { t: 'repeat', body, cond, line };
  }
  function parseStatement(): Stmt {
    const start = peek();
    if (atWord('SI')) return parseIf();
    if (atWord('POUR')) return parseFor();
    if (atWord('TANT')) { next(); expectWord('QUE'); return parseWhile(start.line); }
    if (atWord('REPETER')) return parseRepeat();
    if (atWord('RETOURNER')) { next(); const e = parseExpr(); return { t: 'return', expr: e, line: start.line }; }
    const nameTok = next();
    if (nameTok.k !== 'word') throw new PseudoError(`instruction attendue, trouvé « ${nameTok.v || 'fin du texte'} » (ligne ${nameTok.line})`);
    let idx: Expr | null = null;
    if (peek().k === 'punct' && peek().v === '[') { next(); idx = parseExpr(); expectPunct(']'); }
    if (peek().k === 'punct' && peek().v === '←') { next(); const e = parseExpr(); return { t: 'assign', target: { name: nameTok.v, idx }, expr: e, line: start.line }; }
    if (peek().k === 'punct' && peek().v === '(') {
      next();
      const args: Expr[] = [];
      if (!(peek().k === 'punct' && peek().v === ')')) { args.push(parseExpr()); while (peek().k === 'punct' && peek().v === ',') { next(); args.push(parseExpr()); } }
      expectPunct(')');
      return { t: 'call', name: nameTok.v, args, line: start.line };
    }
    throw new PseudoError(`instruction incomplète près de « ${nameTok.v} » (ligne ${nameTok.line})`);
  }
  function parseParamList(): string[] {
    expectPunct('(');
    const params: string[] = [];
    if (!(peek().k === 'punct' && peek().v === ')')) {
      for (;;) {
        params.push(next().v);
        if (peek().k === 'punct' && peek().v === ':') { next(); next(); } // type annoté, ignoré
        if (peek().k === 'punct' && peek().v === ',') { next(); continue; }
        break;
      }
    }
    expectPunct(')');
    return params;
  }
  function parseFuncDef(): FuncDef {
    const isProc = atWord('PROCEDURE');
    next();
    const name = next().v;
    const params = parseParamList();
    if (!isProc && peek().k === 'punct' && peek().v === ':') { next(); next(); } // type de retour, ignoré
    const body = parseBlock([isProc ? 'FINPROCEDURE' : 'FINFONCTION']);
    expectWord(isProc ? 'FINPROCEDURE' : 'FINFONCTION');
    return { name, params, body, isProc };
  }

  const main: Stmt[] = []; const functions = new Map<string, FuncDef>();
  while (peek().k !== 'eof') {
    if (atWord('FONCTION', 'PROCEDURE')) { const fn = parseFuncDef(); functions.set(deaccent(fn.name), fn); }
    else main.push(parseStatement());
  }
  return { main, functions };
}

/** Parse une simple expression d'appel (ex. "Factorielle(4)"), fournie par `PseudoTest.call`. */
export function parseExprOnly(source: string): Expr {
  const toks = tokenize(source);
  let p = 0;
  const peek = (o = 0) => toks[Math.min(p + o, toks.length - 1)];
  const next = () => toks[p++];
  // petite copie locale minimaliste suffisante pour un appel simple `Nom(args)` ou une expression simple
  const name = next();
  if (name.k === 'word' && peek().k === 'punct' && peek().v === '(') {
    next();
    const args: Expr[] = [];
    if (!(peek().k === 'punct' && peek().v === ')')) {
      args.push(parseSubExpr());
      while (peek().k === 'punct' && peek().v === ',') { next(); args.push(parseSubExpr()); }
    }
    return { t: 'call', name: name.v, args };
  }
  if (name.k === 'num') return { t: 'num', v: parseFloat(name.v) };
  if (name.k === 'word') return { t: 'var', name: name.v };
  throw new PseudoError('expression d’appel invalide');

  function parseSubExpr(): Expr {
    const t = next();
    if (t.k === 'num') return { t: 'num', v: parseFloat(t.v) };
    if (t.k === 'str') return { t: 'str', v: t.v };
    if (t.k === 'word') return { t: 'var', name: t.v };
    throw new PseudoError('argument invalide');
  }
}

// ---------------------------------------------------------------- interpréteur
type Env = Map<string, PseudoVal>;
class ReturnSignal { constructor(public value: PseudoVal) {} }

export interface PseudoRunResult {
  ok: boolean;
  error?: string;
  outputs: PseudoVal[];
  trace: string[];
  vars: Record<string, PseudoVal>;
  result?: PseudoVal;
}

const MAX_STEPS = 200000;
const MAX_DEPTH = 300;
const fmt = (v: PseudoVal): string => (Array.isArray(v) ? `[${v.map(fmt).join(', ')}]` : typeof v === 'boolean' ? (v ? 'VRAI' : 'FAUX') : String(v));

class Runner {
  outputs: PseudoVal[] = [];
  trace: string[] = [];
  steps = 0;
  inputs: PseudoVal[];
  functions: Map<string, FuncDef>;
  constructor(functions: Map<string, FuncDef>, inputs: PseudoVal[]) { this.functions = functions; this.inputs = [...inputs]; }

  private tick() { this.steps++; if (this.steps > MAX_STEPS) throw new PseudoError('limite d’exécution dépassée (boucle infinie probable)'); }
  private note(s: string) { if (this.trace.length < 300) this.trace.push(s); else if (this.trace.length === 300) this.trace.push('… (trace tronquée)'); }

  evalExpr(e: Expr, env: Env, depth: number): PseudoVal {
    this.tick();
    switch (e.t) {
      case 'num': return e.v;
      case 'str': return e.v;
      case 'bool': return e.v;
      case 'var': {
        if (!env.has(e.name)) throw new PseudoError(`variable non définie : ${e.name}`);
        return env.get(e.name)!;
      }
      case 'index': {
        const arr = env.get(e.name);
        if (!Array.isArray(arr)) throw new PseudoError(`${e.name} n’est pas un tableau`);
        const idx = this.evalExpr(e.idx, env, depth);
        if (typeof idx !== 'number') throw new PseudoError('indice non numérique');
        if (idx < 1 || idx > arr.length) throw new PseudoError(`indice ${idx} hors limites pour ${e.name}`);
        return arr[idx - 1];
      }
      case 'un': {
        const v = this.evalExpr(e.e, env, depth);
        if (e.op === '-') { if (typeof v !== 'number') throw new PseudoError('opérande non numérique'); return -v; }
        return !(v as boolean);
      }
      case 'bin': return this.evalBin(e, env, depth);
      case 'call': return this.callFunction(e.name, e.args, env, depth);
    }
  }

  private evalBin(e: Extract<Expr, { t: 'bin' }>, env: Env, depth: number): PseudoVal {
    if (e.op === 'ET') { const a = this.evalExpr(e.a, env, depth); if (!a) return false; return !!this.evalExpr(e.b, env, depth); }
    if (e.op === 'OU') { const a = this.evalExpr(e.a, env, depth); if (a) return true; return !!this.evalExpr(e.b, env, depth); }
    const a = this.evalExpr(e.a, env, depth);
    const b = this.evalExpr(e.b, env, depth);
    switch (e.op) {
      case '=': return a === b;
      case '<>': return a !== b;
      case '<': return (a as number) < (b as number);
      case '>': return (a as number) > (b as number);
      case '<=': return (a as number) <= (b as number);
      case '>=': return (a as number) >= (b as number);
      case '+': if (typeof a === 'number' && typeof b === 'number') return a + b; throw new PseudoError('addition : opérandes non numériques');
      case '-': return (a as number) - (b as number);
      case '*': return (a as number) * (b as number);
      case '/': if ((b as number) === 0) throw new PseudoError('division par zéro'); return (a as number) / (b as number);
      case 'DIV': if ((b as number) === 0) throw new PseudoError('division par zéro'); return Math.trunc((a as number) / (b as number));
      case 'MOD': if ((b as number) === 0) throw new PseudoError('division par zéro'); return ((a as number) % (b as number) + (b as number)) % (b as number);
      default: throw new PseudoError(`opérateur inconnu ${e.op}`);
    }
  }

  private callFunction(name: string, argExprs: Expr[], env: Env, depth: number): PseudoVal {
    const d = deaccent(name);
    if (d === 'ECRIRE') { const v = this.evalExpr(argExprs[0], env, depth); this.outputs.push(v); this.note(`Ecrire(...) → ${fmt(v)}`); return 0; }
    if (d === 'LIRE') { throw new PseudoError('Lire(...) doit être utilisé comme instruction, pas dans une expression'); }
    const fn = this.functions.get(d);
    if (!fn) throw new PseudoError(`fonction ou procédure inconnue : ${name}`);
    if (depth > MAX_DEPTH) throw new PseudoError('profondeur de récursion dépassée');
    const args = argExprs.map((a) => this.evalExpr(a, env, depth));
    const callEnv: Env = new Map();
    fn.params.forEach((p, i) => callEnv.set(p, args[i]));
    try {
      this.execBlock(fn.body, callEnv, depth + 1);
    } catch (sig) {
      if (sig instanceof ReturnSignal) return sig.value;
      throw sig;
    }
    if (fn.isProc) return 0;
    throw new PseudoError(`la fonction ${name} ne retourne aucune valeur (RETOURNER manquant)`);
  }

  execStmt(s: Stmt, env: Env, depth: number) {
    this.tick();
    switch (s.t) {
      case 'assign': {
        const v = this.evalExpr(s.expr, env, depth);
        if (s.target.idx) {
          const arr = env.get(s.target.name);
          if (!Array.isArray(arr)) throw new PseudoError(`${s.target.name} n’est pas un tableau`);
          const idx = this.evalExpr(s.target.idx, env, depth);
          if (typeof idx !== 'number' || idx < 1 || idx > arr.length) throw new PseudoError(`indice hors limites pour ${s.target.name}`);
          arr[idx - 1] = v;
          this.note(`L${s.line}: ${s.target.name}[${idx}] ← ${fmt(v)}`);
        } else {
          env.set(s.target.name, v);
          this.note(`L${s.line}: ${s.target.name} ← ${fmt(v)}`);
        }
        return;
      }
      case 'if': {
        const c = this.evalExpr(s.cond, env, depth);
        this.execBlock(c ? s.then : s.else, env, depth);
        return;
      }
      case 'for': {
        const from = this.evalExpr(s.from, env, depth) as number;
        const to = this.evalExpr(s.to, env, depth) as number;
        for (let i = from; i <= to; i++) { env.set(s.v, i); this.execBlock(s.body, env, depth); }
        return;
      }
      case 'while': {
        while (this.evalExpr(s.cond, env, depth)) this.execBlock(s.body, env, depth);
        return;
      }
      case 'repeat': {
        do { this.execBlock(s.body, env, depth); } while (!this.evalExpr(s.cond, env, depth));
        return;
      }
      case 'return': throw new ReturnSignal(this.evalExpr(s.expr, env, depth));
      case 'call': {
        const d = deaccent(s.name);
        if (d === 'LIRE') {
          const arg = s.args[0];
          if (!arg || (arg.t !== 'var' && arg.t !== 'index')) throw new PseudoError('Lire(...) attend une variable');
          if (this.inputs.length === 0) throw new PseudoError('plus de valeur disponible pour Lire(...)');
          const v = this.inputs.shift()!;
          if (arg.t === 'var') { env.set(arg.name, v); this.note(`L${s.line}: Lire(${arg.name}) → ${fmt(v)}`); }
          else {
            const arr = env.get(arg.name);
            if (!Array.isArray(arr)) throw new PseudoError(`${arg.name} n’est pas un tableau`);
            const idx = this.evalExpr(arg.idx, env, depth) as number;
            arr[idx - 1] = v;
            this.note(`L${s.line}: Lire(${arg.name}[${idx}]) → ${fmt(v)}`);
          }
          return;
        }
        if (d === 'ECRIRE') { const v = this.evalExpr(s.args[0], env, depth); this.outputs.push(v); this.note(`L${s.line}: Ecrire(...) → ${fmt(v)}`); return; }
        this.callFunction(s.name, s.args, env, depth);
        return;
      }
    }
  }

  execBlock(stmts: Stmt[], env: Env, depth: number) { for (const s of stmts) this.execStmt(s, env, depth); }
}

export interface PseudoTest {
  label: string;
  /** Variables préchargées (ex. un tableau déjà rempli, une taille n). */
  vars?: Record<string, PseudoVal>;
  /** Valeurs fournies successivement à chaque Lire(...). */
  inputs?: PseudoVal[];
  /** Expression d'appel évaluée après le programme principal (ex. "Factorielle(4)"). */
  call?: string;
  /** Sorties Ecrire(...) attendues, dans l'ordre (comparaison souple). */
  expectOutputs?: PseudoVal[];
  /** Valeurs finales de variables attendues. */
  expectVars?: Record<string, PseudoVal>;
  /** Valeur attendue de `call`. */
  expectResult?: PseudoVal;
}

function looseEq(a: PseudoVal, b: PseudoVal): boolean {
  if (typeof a === 'number' || typeof b === 'number') {
    const an = typeof a === 'number' ? a : parseFloat(String(a).replace(',', '.'));
    const bn = typeof b === 'number' ? b : parseFloat(String(b).replace(',', '.'));
    if (!Number.isNaN(an) && !Number.isNaN(bn)) return Math.abs(an - bn) <= 1e-6;
  }
  return String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
}

/** Exécute le programme source pour un scénario de test et compare aux attentes. */
export function runPseudoTest(source: string, test: PseudoTest): PseudoRunResult {
  try {
    const prog = parseProgram(source);
    const runner = new Runner(prog.functions, test.inputs ?? []);
    const env: Env = new Map();
    for (const [k, v] of Object.entries(test.vars ?? {})) env.set(k, Array.isArray(v) ? [...v] : v);
    runner.execBlock(prog.main, env, 0);
    let result: PseudoVal | undefined;
    if (test.call) {
      const expr = parseExprOnly(test.call);
      result = runner.evalExpr(expr, env, 1);
    }
    let ok = true;
    if (test.expectOutputs) {
      ok = ok && test.expectOutputs.length === runner.outputs.length && test.expectOutputs.every((v, i) => looseEq(v, runner.outputs[i]));
    }
    if (test.expectVars) {
      for (const [k, v] of Object.entries(test.expectVars)) { if (!env.has(k) || !looseEq(v, env.get(k)!)) ok = false; }
    }
    if (test.expectResult !== undefined) { ok = ok && result !== undefined && looseEq(test.expectResult, result); }
    const vars: Record<string, PseudoVal> = {}; for (const [k, v] of env) vars[k] = v;
    return { ok, outputs: runner.outputs, trace: runner.trace, vars, result };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, error: message, outputs: [], trace: [`Erreur : ${message}`], vars: {} };
  }
}

/** Analyse seule (pour une prévisualisation d'exécution dans la console, sans jeu de test). */
export function tryParse(source: string): { ok: true } | { ok: false; error: string } {
  try { parseProgram(source); return { ok: true }; } catch (err) { return { ok: false, error: err instanceof Error ? err.message : String(err) }; }
}
