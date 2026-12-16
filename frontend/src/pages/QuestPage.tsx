import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { Check, Cross as X } from '@getpapillon/papicons';
import { fireConfetti } from '@/components/Celebrations';
import { HoodedFigure } from '@/components/quest/HoodedFigure';
import { SqlConsole } from '@/components/quest/SqlConsole';
import type { LogEntry } from '@/components/quest/SqlConsole';
import { ShellConsole } from '@/components/quest/ShellConsole';
import { NetConsole } from '@/components/quest/NetConsole';
import { FieldsPanel } from '@/components/quest/FieldsPanel';
import { MatchBoard } from '@/components/quest/MatchBoard';
import { PseudoConsole } from '@/components/quest/PseudoConsole';
import { rich, sub } from '@/components/quest/rich';
import { StarRatingPrompt } from '@/components/StarRating';
import '@/components/quest/quest.css';
import { cue, isMuted, setMuted, startAmbience, stopAmbience } from '@/lib/ambience';
import { sfxMissionComplete, sfxSpeak } from '@/lib/sfx';
import { getModule, loadQuests } from '@/lib/content';
import { levelFromXp } from '@/lib/gamification';
import type { OracleSession, StmtResult } from '@/lib/oracleSession';
import { checkCliStep, checkConfigStep, checkFieldsStep, checkMatchStep, checkPlsqlStep, checkPseudoStep, checkShellStep, checkSqlStep } from '@/lib/questChecks';
import { NetSim } from '@/lib/netsim';
import type { StepVerdict } from '@/lib/questChecks';
import { newSession } from '@/lib/sqlRuntime';
import type { Quest, QuestStep, Summary } from '@/lib/types';
import { encodeNanoSaveEvent, initialState, isNanoSaveEvent, nanoTargetFromOutput, replayShellEvent, runLine, writeVirtualFile } from '@/lib/vshell';
import type { ShellState } from '@/lib/vshell';
import { useAuth } from '@/state/AuthContext';
import { useStore } from '@/state/Store';

interface Saved { accepted: boolean; step: number; history: string[]; code: Record<string, string> }
const pick = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)];
const START = ['Concentre-toi. Chaque commande compte.', 'Rien n’est chronométré, mais ils nous cherchent.', 'Lis bien la consigne avant de taper quoi que ce soit.'];
const GOOD = ['Propre. Aucune trace.', 'Exactement ce qu’il fallait.', 'Bien joué. On avance.'];
const BAD = ['Ce n’est pas ça. Regarde les critères qui échouent.', 'Mauvaise piste. Relis la consigne.', 'Attention, ils se rapprochent.'];
const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Texte qui s'écrit lettre par lettre, comme dans le prototype. */
function useTyped(text: string) {
  const [n, setN] = useState(0);
  const skipped = useRef(false);
  useEffect(() => {
    skipped.current = false;
    if (text) sfxSpeak();
    if (reduced()) { setN(text.length); return; }
    setN(0);
    let i = 0;
    const t = window.setInterval(() => {
      if (skipped.current) { window.clearInterval(t); return; }
      i += 1;
      setN(i);
      if (i >= text.length) window.clearInterval(t);
    }, 18);
    return () => window.clearInterval(t);
  }, [text]);
  return { shown: text.slice(0, n), typing: n < text.length, skip: () => { skipped.current = true; setN(text.length); } };
}

/** Une clé par mission : changer de mission repart d'un état vierge (session SQL, journal, étape). */
export default function QuestPage() {
  const { questId } = useParams();
  return <QuestRunner key={questId} />;
}

function QuestRunner() {
  const { moduleId, questId } = useParams();
  const m = getModule(moduleId);
  const nav = useNavigate();
  const { user } = useAuth();
  const { state, finishQuest } = useStore();
  const name = user?.username ?? 'Agent';

  const [quests, setQuests] = useState<Quest[] | null>(null);
  const quest = quests?.find((q) => q.id === questId);
  const [ready, setReady] = useState(false);
  const [phase, setPhase] = useState<'intro' | 'brief' | 'mission' | 'done'>('intro');
  const [di, setDi] = useState(0);
  const [tense, setTense] = useState(false);
  const [flash, setFlash] = useState(false);
  const [muted, setMute] = useState(isMuted());
  const [bubble, setBubble] = useState('');
  const [stepIdx, setStepIdx] = useState(0);
  const [stepDone, setStepDone] = useState(false);
  const [alert, setAlert] = useState(0);
  const [traced, setTraced] = useState(false);
  const [verdict, setVerdict] = useState<StepVerdict | null>(null);
  const [fails, setFails] = useState(0);
  const [hints, setHints] = useState(0);
  const [refOpen, setRefOpen] = useState(false);
  const [picked, setPicked] = useState<number[]>([]);
  const [code, setCode] = useState<Record<string, string>>({});
  const [log, setLog] = useState<LogEntry[]>([]);
  const [cmds, setCmds] = useState<string[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [, tick] = useState(0);

  const session = useRef<OracleSession | null>(null);
  const baseline = useRef(0);
  const results = useRef<StmtResult[]>([]);
  const shell = useRef<ShellState | null>(null);
  const shellCmds = useRef<{ cmd: string; error: boolean }[]>([]);
  const shellPersistence = useRef<string[]>([]);
  const net = useRef<NetSim | null>(null);
  const netCmds = useRef<{ dev: string; cmd: string; error: boolean }[]>([]);
  const [netDev, setNetDev] = useState('');
  const [netLogs, setNetLogs] = useState<Record<string, LogEntry[]>>({});
  const [netHist, setNetHist] = useState<Record<string, string[]>>({});
  const [fieldVals, setFieldVals] = useState<Record<string, Record<string, string>>>({});
  const nid = useRef(1);
  const audioOn = useRef(false);
  const storeKey = `akademia:quest:${user?.id ?? 'anon'}:${moduleId}:${questId}`;
  const already = !!quest && !!state.quests?.[quest.moduleId]?.includes(quest.id);
  const line = phase === 'intro' && quest ? sub(quest.dialogue[di] ?? '', name) : bubble;
  const { shown, typing, skip } = useTyped(line);

  const save = useCallback((patch: Partial<Saved>) => {
    try {
      const cur = JSON.parse(localStorage.getItem(storeKey) ?? 'null') as Saved | null;
      localStorage.setItem(storeKey, JSON.stringify({ accepted: true, step: 0, history: [], code: {}, ...cur, ...patch }));
    } catch { /* stockage indisponible */ }
  }, [storeKey]);

  useEffect(() => {
    if (!moduleId) return;
    let alive = true;
    loadQuests(moduleId).then((x) => alive && setQuests(x)).catch(() => alive && setQuests([]));
    return () => { alive = false; };
  }, [moduleId]);

  // Environnement de départ : on construit la base de la mission, puis on rejoue ce que l'étudiant avait déjà fait.
  useEffect(() => {
    if (!quest) return;
    let alive = true;
    (async () => {
      let saved: Saved | null = null;
      try { saved = JSON.parse(localStorage.getItem(storeKey) ?? 'null') as Saved | null; } catch { /* ignoré */ }
      if (quest.steps.some((s) => s.kind === 'sql')) {
        const s = await newSession();
        for (const stmt of [...(quest.setup ?? []), ...(quest.setupPending ?? [])]) s.run(stmt);
        baseline.current = s.history.length;
        if (saved?.accepted) for (const h of saved.history) s.run(h);
        if (!alive) { s.close(); return; }
        session.current = s;
      }
      if (quest.steps.some((s) => s.kind === 'shell')) {
        let st = initialState(name.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'agent');
        for (const h of quest.setupShell ?? []) st = runLine(st, h).state;
        shellPersistence.current = saved?.accepted ? saved.history ?? [] : [];
        for (const h of shellPersistence.current) st = replayShellEvent(st, h).state;
        shell.current = st;
      }
      if (quest.net) {
        const sim = new NetSim(quest.net);
        if (saved?.accepted) for (const h of saved.history) { const [dv, ...rest] = h.split('\u0001'); if (dv && rest.length) sim.exec(dv, rest.join('\u0001')); }
        net.current = sim;
        const first = quest.steps.find((x) => x.kind === 'cli');
        if (first && first.kind === 'cli') setNetDev(first.devices[0]);
      }
      if (!alive) return;
      if (saved?.accepted && saved.step < quest.steps.length) {
        setCode(saved.code ?? {});
        setStepIdx(saved.step);
        setCmds((saved.history ?? []).filter((item) => !isNanoSaveEvent(item)));
        setTense(true);
        setPhase('mission');
        setBubble(`Content de te revoir, ${name}. Reprenons à l’étape ${saved.step + 1}.`);
      }
      setReady(true);
    })();
    return () => { alive = false; session.current?.close(); session.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quest?.id]);

  // Ambiance : sonore (après un geste) et couleur de la barre du navigateur sur mobile.
  useEffect(() => {
    if (!tense) return;
    const meta = document.querySelector('meta[name="theme-color"]');
    const prev = meta?.getAttribute('content') ?? null;
    meta?.setAttribute('content', '#05020f');
    const start = () => { if (!audioOn.current) { audioOn.current = true; startAmbience(); } };
    window.addEventListener('pointerdown', start, { once: true });
    return () => { window.removeEventListener('pointerdown', start); if (prev) meta?.setAttribute('content', prev); };
  }, [tense]);
  useEffect(() => () => { audioOn.current = false; stopAmbience(); }, []);

  const step: QuestStep | undefined = quest?.steps[stepIdx];
  const say = (t: string) => setBubble(t);

  const beginStep = (i: number, first = false) => {
    results.current = [];
    shellCmds.current = [];
    netCmds.current = [];
    setStepIdx(i); setStepDone(false); setVerdict(null); setFails(0); setHints(0); setPicked([]); setRefOpen(false); setAlert((a) => (first ? 0 : a));
    const s = quest!.steps[i];
    if (s.kind === 'cli' && !s.devices.includes(netDev)) setNetDev(s.devices[0]);
    say(`Étape ${i + 1} sur ${quest!.steps.length} : ${s.title}. ${pick(START)}`);
    if (!first) setLog((l) => [...l, { id: nid.current++, kind: 'sys', text: `-- Étape ${i + 1} : ${s.title}` }]);
  };

  const accept = () => {
    setFlash(true);
    window.setTimeout(() => setFlash(false), 1400);
    audioOn.current = true;
    startAmbience();
    window.setTimeout(() => { setTense(true); setPhase('brief'); say(sub('Voilà le dossier, {user}. Lis-le jusqu’au bout avant d’ouvrir la session.', name)); }, 500);
    save({ accepted: true, step: 0 });
  };

  const execute = (script: string) => {
    const s = session.current;
    if (!s) return;
    const res = s.run(script);
    results.current.push(...res);
    const entries: LogEntry[] = [{ id: nid.current++, kind: 'cmd', text: script.trim() }];
    for (const r of res) {
      if (r.kind === 'select' && r.ok) entries.push({ id: nid.current++, kind: 'table', columns: r.columns, rows: r.rows, text: r.text });
      else if (!r.ok) entries.push({ id: nid.current++, kind: 'error', text: r.text });
      else if (r.text) entries.push({ id: nid.current++, kind: 'text', text: r.text });
    }
    setLog((l) => [...l, ...entries]);
    setCmds((c) => [...c, script.trim()]);
    cue(res.some((r) => !r.ok) ? 'ko' : 'type');
    save({ history: s.history.slice(baseline.current) });
    tick((n) => n + 1);
  };

  const executeShell = (line: string) => {
    const st = shell.current;
    if (!st) return undefined;
    const prompt = `$ ${line.trim()}`;
    const { state: next, output, error } = runLine(st, line);
    const nanoPath = nanoTargetFromOutput(output);
    shell.current = next;
    shellCmds.current.push({ cmd: line.trim(), error });
    if (output === '\u0000CLEAR\u0000') {
      setLog([]);
    } else {
      const entries: LogEntry[] = [{ id: nid.current++, kind: 'cmd', text: prompt }];
      if (output && !nanoPath) entries.push({ id: nid.current++, kind: error ? 'error' : 'text', text: output });
      setLog((l) => [...l, ...entries]);
    }
    const cmdHistory = [...cmds, line.trim()];
    setCmds(cmdHistory);
    cue(error ? 'ko' : 'type');
    shellPersistence.current = [...shellPersistence.current, line.trim()];
    save({ history: shellPersistence.current });
    tick((n) => n + 1);
    return nanoPath ?? undefined;
  };

  const saveNano = (path: string, content: string): string | null => {
    const st = shell.current;
    if (!st) return 'Le terminal n’est pas disponible.';
    const result = writeVirtualFile(st, path, content);
    if (result.error) return result.output;
    shell.current = result.state;
    shellPersistence.current = [...shellPersistence.current, encodeNanoSaveEvent(path, content)];
    save({ history: shellPersistence.current });
    tick((n) => n + 1);
    return null;
  };

  const executeNet = (dev: string, line: string) => {
    const sim = net.current;
    if (!sim) return;
    const prompt = `${sim.prompt(dev)} ${line.trim()}`;
    const { output, error } = sim.exec(dev, line);
    netCmds.current.push({ dev, cmd: line.trim(), error });
    const entries: LogEntry[] = [{ id: nid.current++, kind: 'cmd', text: prompt }];
    if (output) entries.push({ id: nid.current++, kind: error ? 'error' : 'text', text: output });
    setNetLogs((l) => ({ ...l, [dev]: [...(l[dev] ?? []), ...entries] }));
    const hist = [...cmds, `${dev}\u0001${line.trim()}`];
    setCmds(hist);
    setNetHist((h) => ({ ...h, [dev]: [...(h[dev] ?? []), line.trim()] }));
    cue(error ? 'ko' : 'type');
    save({ history: hist });
    tick((n) => n + 1);
  };
  const noteNet = (dev: string, text: string) => setNetLogs((l) => ({ ...l, [dev]: [...(l[dev] ?? []), { id: nid.current++, kind: 'sys', text }] }));

  const solved = (v: StepVerdict) => {
    setVerdict(v); setStepDone(true); setAlert((a) => Math.max(0, a - 20)); cue('ok'); say(pick(GOOD));
    save({
      step: stepIdx + 1,
      code,
      history: session.current ? session.current.history.slice(baseline.current) : step?.kind === 'shell' ? shellPersistence.current : cmds,
    });
  };
  const failed = (v: StepVerdict | null) => {
    setVerdict(v); setFails((f) => f + 1); cue('ko'); say(pick(BAD));
    const n = Math.min(100, alert + 20);
    setAlert(n);
    if (n >= 100) setTraced(true);
  };

  const validate = () => {
    if (!step || stepDone) return;
    if (step.kind === 'sql' && session.current) {
      const v = checkSqlStep(session.current, step, { results: results.current });
      v.pass ? solved(v) : failed(v);
    } else if (step.kind === 'plsql') {
      const v = checkPlsqlStep(step, code[step.id] ?? step.template ?? '');
      v.pass ? solved(v) : failed(v);
    } else if (step.kind === 'config') {
      const v = checkConfigStep(step, code[step.id] ?? step.template ?? '');
      v.pass ? solved(v) : failed(v);
    } else if (step.kind === 'cli' && net.current) {
      const v = checkCliStep(net.current, step, { cmds: netCmds.current });
      v.pass ? solved(v) : failed(v);
    } else if (step.kind === 'fields') {
      const v = checkFieldsStep(step, fieldVals[step.id] ?? {});
      v.pass ? solved(v) : failed(v);
    } else if (step.kind === 'shell' && shell.current) {
      const v = checkShellStep(shell.current, step, { cmds: shellCmds.current });
      v.pass ? solved(v) : failed(v);
    } else if (step.kind === 'pseudo') {
      const v = checkPseudoStep(step, code[step.id] ?? step.template ?? '');
      v.pass ? solved(v) : failed(v);
    } else if (step.kind === 'match') {
      const v = checkMatchStep(step, fieldVals[step.id] ?? {});
      v.pass ? solved(v) : failed(v);
    }
  };

  const answer = (i: number) => {
    if (!step || step.kind !== 'choice' || stepDone || picked.includes(i)) return;
    if (i === step.answer) { setPicked((p) => [...p, i]); solved({ pass: true, items: [] }); }
    else { setPicked((p) => [...p, i]); failed(null); }
  };

  const next = async () => {
    if (!quest) return;
    if (stepIdx + 1 < quest.steps.length) { beginStep(stepIdx + 1); return; }
    setPhase('done'); setTense(false); audioOn.current = false; stopAmbience();
    say(sub(quest.outro, name));
    fireConfetti(true);
    sfxMissionComplete();
    try { localStorage.removeItem(storeKey); } catch { /* ignoré */ }
    try { setSummary(await finishQuest(quest, quests?.length ?? 1)); } catch { setSummary(null); }
  };

  if (!m) return <Navigate to="/modules" replace />;
  if (quests && !quest) return <Navigate to={`/m/${m.id}/quetes`} replace />;
  if (!quest || !ready) {
    return (
      <div className="qx-root"><div className="qx-wrap"><p className="qx-kb" role="status">Établissement de la connexion sécurisée…</p></div></div>
    );
  }

  const order = String(quest.order ?? quests!.indexOf(quest) + 1).padStart(2, '0');
  const nextQuest = quests!.find((q) => (q.order ?? 99) > (quest.order ?? 0) && !state.quests?.[q.moduleId]?.includes(q.id));
  const mapPath = `/m/${m.id}/quetes`;
  const hot = quest.priority === 'Critique' ? 'hot' : quest.priority === 'Haute' ? 'mid' : '';

  return (
    <div className={`qx-root ${tense ? 'qx-tense' : ''}`} role="dialog" aria-label={`Mission : ${quest.title}`} style={{ '--a': m.color } as CSSProperties}>
      {flash && <div className="qx-flash" aria-hidden="true" />}
      <div className="qx-wrap">
        <header className="qx-hud">
          <h1 className="qx-title"><span aria-hidden="true">{m.emoji} </span>{phase === 'intro' ? 'Appel entrant' : `Mission ${order}`}</h1>
          <span style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {tense && <button type="button" className="qx-pill" onClick={() => { setMuted(!muted); setMute(!muted); }} aria-pressed={muted}>{muted ? 'Son coupé' : 'Son activé'}</button>}
            <span className="qx-pill">Niv. {levelFromXp(state.xp)} · {state.xp} XP</span>
            <button type="button" className="qx-pill" onClick={() => nav(mapPath)}>Quitter</button>
          </span>
        </header>

        {phase !== 'intro' && (
          <div className="qx-alert">
            <span>{alert >= 70 ? 'Alerte' : 'Discrétion'}</span>
            <div className="qx-bar" role="progressbar" aria-label="Niveau d’alerte" aria-valuenow={alert} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${alert}%` }} /></div>
          </div>
        )}

        <div className="qx-stage">
          <HoodedFigure size={phase === 'intro' ? 150 : 84} talk={typing} />
          <div className="qx-bub" aria-live="polite" onClick={skip}>{shown}</div>
        </div>

        {phase === 'intro' && (
          <div className="qx-nav" style={{ marginTop: 8 }}>
            {di < quest.dialogue.length - 1 ? (
              <button type="button" className="qx-b" onClick={() => { if (typing) skip(); else setDi(di + 1); }}>Suivant</button>
            ) : (
              <>
                <button type="button" className="qx-b hot" onClick={accept}>J’accepte la mission</button>
                <button type="button" className="qx-b g" onClick={() => nav(mapPath)}>Pas maintenant</button>
              </>
            )}
          </div>
        )}

        {phase === 'brief' && (
          <>
            <div className="qx-card">
              <h2>{quest.title}</h2>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '6px 0' }}>
                <span className="qx-tag">{quest.level}</span>
                <span className={`qx-tag ${hot}`}>Risque : {quest.priority}</span>
                <span className="qx-tag">{quest.minutes} min</span>
                <span className="qx-tag">{quest.client}</span>
              </div>
              {quest.context.map((p, i) => <p key={i}>{rich(p, name)}</p>)}
              <h3>Objectifs</h3>
              <ul>{quest.objectives.map((o, i) => <li key={i}>{o}</li>)}</ul>
              {quest.chapters && quest.chapters.length > 0 && (
                <p className="qx-kb">Cours à connaître : {quest.chapters.map((c) => m.chapters.find((x) => x.id === c)).filter(Boolean).map((c) => `${c!.number} ${c!.title}`).join(' · ')}</p>
              )}
            </div>
            <div className="qx-nav">
              <button type="button" className="qx-b" onClick={() => { setPhase('mission'); beginStep(0, true); }}>Ouvrir la session</button>
            </div>
          </>
        )}

        {phase === 'mission' && step && (
          <>
            <div className="qx-card">
              <div className="qx-tools">
                <button type="button" className="qx-b g" onClick={() => setRefOpen((o) => !o)} aria-expanded={refOpen}>Aide-mémoire</button>
                <button type="button" className="qx-b g" disabled={!step.hints?.length || hints >= (step.hints?.length ?? 0)} onClick={() => setHints((h) => h + 1)}>Indice</button>
              </div>
              <h2>{step.title}</h2>
              <div className="qx-kb">Étape {stepIdx + 1}/{quest.steps.length}{already ? ' · mission déjà accomplie' : ''}</div>
              {step.hints?.slice(0, hints).map((h, i) => <p key={i} className="qx-kb" style={{ clear: 'both' }}>Indice {i + 1} : {h}</p>)}
              {refOpen && (
                <div style={{ clear: 'both', borderTop: '1px dashed var(--a)', marginTop: 8, paddingTop: 6 }}>
                  {quest.reference?.map((r, i) => (<div key={i}><h3>{r.title}</h3><pre className="qx-pre">{r.sql}</pre></div>))}
                  {quest.chapters?.map((c) => m.chapters.find((x) => x.id === c)).filter(Boolean).map((c) => (
                    <p key={c!.id} className="qx-kb"><a href={`/m/${m.id}/lire/${c!.id}`} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--a)' }}>Relire le chapitre {c!.number} : {c!.title}</a></p>
                  ))}
                </div>
              )}
            </div>
            <div className="qx-pips">{quest.steps.map((s, k) => <i key={s.id} className={k < stepIdx || (k === stepIdx && stepDone) ? 'on' : k === stepIdx ? 'cur' : ''} />)}</div>
            <div className="qx-card qx-mission">{rich(step.task, name)}</div>

            {step.kind === 'sql' && session.current && (
              <SqlConsole session={session.current} user={name} log={log} history={cmds} onExecute={execute} disabled={stepDone || traced} />
            )}
            {step.kind === 'shell' && shell.current && (
              <ShellConsole state={shell.current} log={log} history={cmds} onExecute={executeShell} onSaveNano={saveNano} disabled={stepDone || traced} />
            )}
            {step.kind === 'cli' && net.current && (
              <NetConsole sim={net.current} devices={step.devices} active={netDev || step.devices[0]} onSelect={setNetDev} logs={netLogs} history={netHist} onExecute={executeNet} onNote={noteNet} disabled={stepDone || traced} />
            )}
            {step.kind === 'fields' && (
              <FieldsPanel step={step} values={fieldVals[step.id] ?? {}} onChange={(id, v) => setFieldVals((f) => ({ ...f, [step.id]: { ...(f[step.id] ?? {}), [id]: v } }))} disabled={stepDone || traced} verdict={verdict?.items ?? null} user={name} />
            )}
            {(step.kind === 'plsql' || step.kind === 'config') && (
              <textarea
                className="qx-ed"
                value={code[step.id] ?? step.template ?? ''}
                onChange={(e) => setCode((c) => ({ ...c, [step.id]: e.target.value }))}
                disabled={stepDone || traced}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                aria-label={step.kind === 'config' ? `Éditeur : ${step.filename}` : 'Éditeur PL/SQL'}
              />
            )}
            {step.kind === 'pseudo' && (
              <PseudoConsole
                step={step}
                value={code[step.id] ?? step.template ?? ''}
                onChange={(v) => setCode((c) => ({ ...c, [step.id]: v }))}
                disabled={stepDone || traced}
              />
            )}
            {step.kind === 'match' && (
              <MatchBoard
                step={step}
                values={fieldVals[step.id] ?? {}}
                onChange={(itemId, catId) => setFieldVals((f) => ({ ...f, [step.id]: { ...(f[step.id] ?? {}), [itemId]: catId } }))}
                disabled={stepDone || traced}
                verdict={verdict?.items ?? null}
              />
            )}
            {step.kind === 'choice' && step.options.map((o, i) => (
              <button
                key={i}
                type="button"
                className={`qx-opt ${stepDone && i === step.answer ? 'ok' : picked.includes(i) ? 'ko' : ''}`}
                disabled={stepDone || picked.includes(i) || traced}
                onClick={() => answer(i)}
              >{o}</button>
            ))}

            {verdict && verdict.items.length > 0 && (
              <div className="qx-card" aria-live="polite">
                <h3>{step.kind === 'plsql' ? 'Revue de code' : (step.kind === 'config' || step.kind === 'pseudo') ? 'Revue de configuration' : (step.kind === 'fields' || step.kind === 'match') ? 'Résultat de tes réponses' : 'Critères de validation'} : {verdict.items.filter((i) => i.ok).length}/{verdict.items.length}</h3>
                <ul className="qx-crit">
                  {verdict.items.map((it, i) => (
                    <li key={i} className={it.ok ? 'ok' : 'ko'}><span className="ic">{it.ok ? <Check size={13} /> : <X size={13} />}</span><span>{it.label}</span></li>
                  ))}
                </ul>
              </div>
            )}

            {fails >= 2 && !stepDone && step.kind !== 'choice' && (
              <div className="qx-card"><h3>Solution de référence</h3><pre className="qx-pre">{typeof step.solution === 'string' ? step.solution : step.solution.map((b) => `[${b.device}]\n${b.lines.join('\n')}`).join('\n\n')}</pre></div>
            )}

            {stepDone && (
              <div className="qx-card qx-fb">
                <h3>Étape réussie</h3>
                <p>{step.explain}</p>
              </div>
            )}

            <div className="qx-nav">
              {!stepDone && step.kind !== 'choice' && <button type="button" className="qx-b" onClick={validate} disabled={traced}>{step.kind === 'plsql' || step.kind === 'config' || step.kind === 'pseudo' ? 'Soumettre à la revue' : step.kind === 'fields' || step.kind === 'match' ? 'Vérifier mes réponses' : 'Valider l’étape'}</button>}
              {stepDone && <button type="button" className="qx-b" onClick={next}>{stepIdx + 1 < quest.steps.length ? 'Étape suivante' : 'Terminer la mission'}</button>}
            </div>
          </>
        )}

        {phase === 'done' && (
          <>
            <div className="qx-card qx-fb">
              <h2>Mission accomplie</h2>
              <p className="qx-kb">{quest.title}</p>
              <h3>Ce qu’il faut retenir</h3>
              <ul>{quest.debrief.map((d, i) => <li key={i}>{d}</li>)}</ul>
              {summary ? (
                <>
                  <h3>Récompense</h3>
                  <ul>{summary.lines.map((l, i) => <li key={i}>{l.label} : +{l.xp} XP</li>)}</ul>
                  {summary.levelUp && <p><strong>Nouveau niveau : {summary.newLevel}</strong></p>}
                </>
              ) : (<p className="qx-kb">Mission déjà accomplie : pas de nouvelle récompense, mais l’entraînement compte.</p>)}
              {m && <StarRatingPrompt moduleId={m.id} type="quest" itemId={quest.id} />}
            </div>
            <div className="qx-nav">
              {nextQuest && <Link className="qx-b" to={`${mapPath}/${nextQuest.id}`} style={{ textDecoration: 'none' }}>Mission suivante</Link>}
              <Link className="qx-b g" to={mapPath} style={{ textDecoration: 'none' }}>Retour aux missions</Link>
            </div>
          </>
        )}
      </div>

      {traced && (
        <div className="qx-over" role="alertdialog" aria-label="Connexion tracée">
          <div className="qx-card">
            <h2 style={{ color: 'var(--pink)' }}>Connexion tracée</h2>
            <p>Trop d’erreurs d’affilée : ils ont repéré la session. Coupe, respire, relis la consigne et le cours, puis reprends l’étape.</p>
            <div className="qx-nav" style={{ justifyContent: 'center' }}>
              <button type="button" className="qx-b" onClick={() => { setTraced(false); setAlert(0); setVerdict(null); }}>Reprendre l’étape</button>
              <button type="button" className="qx-b g" onClick={() => nav(mapPath)}>Quitter la mission</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
