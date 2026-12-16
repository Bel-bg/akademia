import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Clock, TextBubble, Play, Cross as X } from '@getpapillon/papicons';
import type { Formation, ModuleMeta } from '@/lib/types';
import { useStore } from '@/state/Store';
import { Bar, Tag } from './ui';
import { GlassesCloud } from './GlassesCloud';
import { CoachBubble, UserBubble } from './CoachBubble';
import { AnimatedEmoji } from './AnimatedEmoji';
import { FormationShareAction } from './FormationShareModal';
import { sfxSpeak } from '@/lib/sfx';
import { formationUpdateKey, hasUnseenUpdate, isRecentlyPublished } from '@/lib/novelty';

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const typingTime = (t: string) => Math.min(1700, 650 + t.length * 13);
const IDLE_TEXT = 'Survole une formation pour que je t’en dise plus 👀';

export function formationProgress(done: string[] | undefined, f: Formation) {
  const n = f.lessons.filter((l) => done?.includes(l.id)).length;
  return { n, total: f.lessons.length, pct: f.lessons.length ? n / f.lessons.length : 0 };
}

/**
 * Section « Formations » : la liste des formations du module, avec Nimbo qui flotte à côté et
 * commente la formation survolée (ou touchée au clavier/tactile via le focus).
 */
export default function FormationShowcase({ module: m, formations }: { module: ModuleMeta; formations: Formation[] }) {
  const [openChat, setOpenChat] = useState<Formation | null>(null);
  const [active, setActive] = useState<Formation | null>(null);
  const nav = useNavigate();
  const { state } = useStore();

  const go = (x: Formation) => nav(`/m/${m.id}/formation/${x.id}`);

  return (
    <section aria-label="Formations" className="space-y-3">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="h-display text-2xl">Formations coachées</h2>
          <p className="text-sm font-semibold text-muted">Un sujet précis, un coach, des exercices : tu ressors expert.</p>
        </div>
        <span className="chip bg-gold/25 text-ink">{formations.length} formation{formations.length > 1 ? 's' : ''}</span>
      </div>

      <div className="space-y-2.5 pb-24 lg:pb-2">
        {formations.map((f) => {
          const done = state.formations?.[`${m.id}:${f.id}`];
          const prog = formationProgress(done, f);
          const hasStarted = prog.n > 0;
          const isCompleted = prog.n >= prog.total && prog.total > 0;
          const isNew = isRecentlyPublished(f.publishedAt) && !hasStarted;
          const isUpdated = hasUnseenUpdate(formationUpdateKey(m.id, f.id), f.updatedAt);

          return (
            <div
              key={f.id}
              role="button"
              tabIndex={0}
              onMouseEnter={() => setActive(f)}
              onMouseLeave={() => setActive((v) => (v?.id === f.id ? null : v))}
              onFocus={() => setActive(f)}
              onBlur={() => setActive((v) => (v?.id === f.id ? null : v))}
              onClick={() => go(f)}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(f); } }}
              className="card group flex cursor-pointer items-center gap-4 border border-line/70 p-4 text-left transition hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-card sm:p-5"
              style={active?.id === f.id ? { background: `linear-gradient(135deg, ${f.color}1a, transparent 65%)` } : undefined}
              aria-label={`Formation : ${f.title}`}
            >
              <span
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-2xl"
                style={{ background: `${f.color}26` }}
              >
                {f.emoji}
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold text-muted">
                  {isCompleted && <Tag tone="done">Terminé</Tag>}
                  {isUpdated && <Tag tone="update">Mis à jour</Tag>}
                  {isNew && <Tag tone="new">Nouveau</Tag>}
                </div>
                <h3 className="h-display truncate text-lg leading-tight text-ink transition group-hover:text-brand sm:text-xl">
                  {f.title}
                </h3>
                <p className="mt-0.5 line-clamp-1 text-xs font-semibold text-muted sm:text-sm">{f.tagline}</p>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-bold text-muted">
                  <span className="flex items-center gap-1"><Clock size={12} /> ~{f.minutes} min</span>
                  <span>{f.lessons.length} leçons</span>
                  <span className="rounded-full px-2" style={{ background: `${f.color}26`, color: f.color }}>{f.level}</span>
                </div>
                {hasStarted && (
                  <div className="mt-2 flex items-center gap-2">
                    <Bar value={prog.pct} color={f.color} h={6} className="max-w-[12rem]" />
                    <span className="text-[11px] font-extrabold text-muted">{prog.n}/{prog.total}</span>
                  </div>
                )}
              </div>

              <div className="flex shrink-0 flex-col items-end gap-2">
                <span className="btn btn-primary !px-3 !py-2 text-xs font-extrabold gap-1.5">
                  {isCompleted ? <Check size={14} /> : <Play size={14} />}
                  <span className="hidden sm:inline">{isCompleted ? 'Revoir' : hasStarted ? 'Continuer' : 'Commencer'}</span>
                </span>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setOpenChat(f); }}
                  className="btn btn-ghost !p-2 text-muted hover:text-brand"
                  aria-label={`Discuter de ${f.title} avec Nimbo`}
                  title="Discuter avec Nimbo"
                >
                  <TextBubble size={16} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <FloatingNimbo formation={active} moduleTitle={m.title} />

      {openChat && (
        <FormationChat
          module={m}
          formations={formations}
          startAt={formations.findIndex((x) => x.id === openChat.id)}
          onClose={() => setOpenChat(null)}
          onPick={go}
        />
      )}
    </section>
  );
}

/**
 * Nimbo flottant : reste visible pendant qu'on parcourt la liste, et commente la formation
 * survolée (ou focus au clavier/tactile) avec un petit effet de frappe avant de révéler le texte.
 */
function FloatingNimbo({ formation, moduleTitle }: { formation: Formation | null; moduleTitle: string }) {
  const [typing, setTyping] = useState(false);
  const [text, setText] = useState(IDLE_TEXT);
  const [color, setColor] = useState<string | undefined>(undefined);
  const run = useRef(0);
  const prevId = useRef<string | null>(null);

  useEffect(() => {
    const token = ++run.current;
    if (!formation) {
      prevId.current = null;
      setTyping(false);
      setText(IDLE_TEXT);
      setColor(undefined);
      return;
    }
    if (prevId.current === formation.id) return; // déjà affiché, pas la peine de rejouer la frappe
    prevId.current = formation.id;
    const line = formation.tagline || formation.pitch[0] || formation.title;
    setTyping(true);
    setColor(formation.color);
    const t = setTimeout(() => {
      if (token !== run.current) return;
      setTyping(false);
      sfxSpeak();
      setText(line);
    }, typingTime(line));
    return () => clearTimeout(t);
  }, [formation]);

  return (
    <div
      className="fixed bottom-24 right-4 z-40 w-[min(19rem,calc(100vw-2rem))] origin-bottom-right transition-all lg:bottom-6 lg:right-6"
      aria-live="polite"
    >
      <div className="relative flex items-end gap-2.5">
        <div className="shrink-0">
          <GlassesCloud size={64} color={color} talking={typing} bob />
        </div>
        <div className="relative min-w-0 flex-1 rounded-3xl rounded-bl-md bg-card px-4 py-3 shadow-pop ring-1 ring-line/70">
          <p className="truncate text-[10px] font-extrabold uppercase tracking-wider text-muted">
            Nimbo · {moduleTitle}
          </p>
          <div key={formation?.id ?? 'idle'} className="title-swap">
            {typing ? (
              <span className="inline-flex items-center gap-1 py-1 text-muted" aria-label="Nimbo écrit…">
                <i className="typing-dot" /><i className="typing-dot" /><i className="typing-dot" />
              </span>
            ) : (
              <p className="text-sm font-bold leading-snug text-ink">{text}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

type Msg = { id: number; who: 'coach' | 'me'; text: string };

/** Discussion d'accueil : Nimbo explique la formation et ses avantages avant de la lancer. */
function FormationChat({ module: m, formations, startAt, onClose, onPick }: {
  module: ModuleMeta; formations: Formation[]; startAt: number; onClose: () => void; onPick: (f: Formation) => void;
}) {
  const [idx, setIdx] = useState(Math.max(0, startAt));
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [typing, setTyping] = useState(false);
  const [benefits, setBenefits] = useState(0);
  const [ready, setReady] = useState(false);
  const run = useRef(0);
  const scroller = useRef<HTMLDivElement>(null);
  const f = formations[idx];

  const say = useCallback(async (token: number, text: string) => {
    setTyping(true); await wait(typingTime(text));
    if (token !== run.current) return false;
    setTyping(false);
    sfxSpeak();
    setMsgs((x) => [...x, { id: x.length + Math.random(), who: 'coach', text }]);
    await wait(260);
    return token === run.current;
  }, []);

  useEffect(() => {
    const token = ++run.current;
    setMsgs([]); setBenefits(0); setReady(false);
    (async () => {
      await wait(250);
      for (const line of f.pitch) { if (!(await say(token, line))) return; }
      for (let k = 1; k <= f.benefits.length; k++) { if (token !== run.current) return; setBenefits(k); await wait(420); }
      if (token !== run.current) return;
      setTyping(true); await wait(700); setTyping(false);
      if (token !== run.current) return;
      sfxSpeak();
      setMsgs((x) => [...x, { id: Math.random(), who: 'coach', text: 'Alors, on se lance ensemble ?' }]);
      setReady(true);
    })();
    return () => { run.current++; };
  }, [f, say]);

  useEffect(() => { scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: 'smooth' }); }, [msgs, typing, benefits, ready]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [onClose]);

  const start = async () => {
    const token = ++run.current;
    setReady(false);
    setMsgs((x) => [...x, { id: Math.random(), who: 'me', text: 'Oui, on commence !' }]);
    await wait(500);
    if (token !== run.current) return;
    await say(token, 'Excellent choix ! Installe-toi, c’est parti…');
    await wait(500);
    if (token === run.current) onPick(f);
  };
  const other = async () => {
    const token = ++run.current;
    setReady(false);
    setMsgs((x) => [...x, { id: Math.random(), who: 'me', text: 'Tu as une autre formation ?' }]);
    await wait(450);
    if (token !== run.current) return;
    if (!(await say(token, 'Bien sûr, regarde celle-ci !'))) return;
    await wait(250);
    if (token === run.current) setIdx((idx + 1) % formations.length);
  };

  let coachSeen = false;
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-ink/55 p-0 backdrop-blur-sm sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={`Présentation : ${f.title}`}>
      <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-4xl bg-bg shadow-pop sm:rounded-4xl animate-pop">
        <header className="flex items-center gap-3 border-b border-line/70 px-4 py-3" style={{ background: `linear-gradient(90deg, ${f.color}30, transparent)` }}>
          <GlassesCloud size={52} color={f.color} talking={typing} bob={false} />
          <div className="min-w-0 flex-1">
            <p className="font-display text-lg font-extrabold leading-none">Nimbo</p>
            <p className="truncate text-xs font-bold text-muted">{typing ? 'écrit…' : `Ton coach · ${m.title}`}</p>
          </div>
          <button type="button" onClick={onClose} className="btn btn-ghost !p-2" aria-label="Fermer"><X size={20} /></button>
        </header>

        <div ref={scroller} className="flex-1 space-y-3 overflow-y-auto px-4 py-5">
          <div className="rise-in rounded-3xl p-4 text-center" style={{ background: `${f.color}1f` }}>
            <h3 className="h-display text-xl">{f.title}</h3>
            <p className="text-xs font-bold text-muted">{f.lessons.length} leçons · ~{f.minutes} min · {f.level}</p>
          </div>

          {msgs.map((x) => {
            if (x.who === 'me') { coachSeen = false; return <UserBubble key={x.id}>{x.text}</UserBubble>; }
            const first = !coachSeen; coachSeen = true;
            return <CoachBubble key={x.id} text={x.text} avatar={first} color={f.color} />;
          })}

          {benefits > 0 && (
            <div className="ml-[3.4rem] space-y-2">
              {f.benefits.slice(0, benefits).map((b) => (
                <div key={b} className="bubble-in flex items-start gap-2.5 rounded-2xl bg-card px-3.5 py-2.5 text-sm font-bold shadow-card ring-1 ring-line/60">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-good text-white"><Check size={13} /></span>
                  <span>{b}</span>
                </div>
              ))}
            </div>
          )}
          {typing && <CoachBubble typing avatar={!coachSeen} color={f.color} />}
        </div>

        <footer className="flex flex-wrap items-center gap-2 border-t border-line/70 bg-card/70 p-3">
          {ready ? (
            <>
              <button type="button" onClick={start} className="btn btn-primary btn-lg flex-1 shine-sweep rise-in"><AnimatedEmoji emoji="" /> On commence !</button>
              {formations.length > 1 && <button type="button" onClick={other} className="btn btn-soft rise-in"><AnimatedEmoji emoji="" /> Une autre formation</button>}
              <FormationShareAction formation={f} moduleTitle={m.title} moduleEmoji={m.emoji} moduleColor={f.color} />
              <button type="button" onClick={onClose} className="btn btn-ghost rise-in">Plus tard</button>
            </>
          ) : (
            <div className="flex w-full items-center justify-between">
              <p className="py-2 text-xs font-bold text-muted">Nimbo te présente la formation…</p>
              <FormationShareAction formation={f} moduleTitle={m.title} moduleEmoji={m.emoji} moduleColor={f.color} />
            </div>
          )}
        </footer>
      </div>
    </div>
  );
}
