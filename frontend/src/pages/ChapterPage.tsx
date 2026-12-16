import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Minus, Plus, Tasks } from '@getpapillon/papicons';
import { Course } from '@/components/Markdown';
import { Spinner } from '@/components/ui';
import { chapterNeighbors, getChapter, getModule, loadChapter } from '@/lib/content';
import { cn } from '@/lib/utils';
import { useStore } from '@/state/Store';
import { Mascot } from '@/components/Mascot';
import { ConfettiBackdrop, HexStarMedal } from '@/components/Decor';
import { fireConfetti } from '@/components/Celebrations';
import { renderWithAnimatedEmojis } from '@/components/AnimatedEmoji';
import { StarRatingPrompt } from '@/components/StarRating';

interface Head {
  id: string;
  text: string;
  level: number;
}

function headingText(el: Element): string {
  const clone = el.cloneNode(true) as Element;
  clone.querySelectorAll('.katex-mathml').forEach((n) => n.remove());
  return (clone.textContent ?? '').replace(/\s+/g, ' ').trim();
}

export default function ChapterPage() {
  const { moduleId, chapterId } = useParams();
  const m = getModule(moduleId);
  const c = m ? getChapter(m, chapterId) : undefined;
  const nav = useNavigate();
  const { state, chapterRead } = useStore();
  const [text, setText] = useState<string | null>(null);
  const [heads, setHeads] = useState<Head[]>([]);
  const [active, setActive] = useState('');
  const [progress, setProgress] = useState(0);
  const [big, setBig] = useState(() => {
    try {
      return localStorage.getItem('akademia:reader') === 'lg';
    } catch {
      return false;
    }
  });
  const [gained, setGained] = useState<number | null>(null);
  const body = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!m || !c) return;
    setText(null);
    setGained(null);
    window.scrollTo(0, 0);
    let live = true;
    loadChapter(m.id, c.file).then((t) => live && setText(t));
    return () => {
      live = false;
    };
  }, [m, c]);

  useEffect(() => {
    if (text === null || !body.current) return;
    const hs = Array.from(body.current.querySelectorAll('h2, h3'))
      .filter((h) => h.id)
      .map((h) => ({ id: h.id, text: headingText(h), level: h.tagName === 'H2' ? 2 : 3 }));
    setHeads(hs);
  }, [text]);

  useEffect(() => {
    const onScroll = () => {
      const el = body.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const total = r.height - window.innerHeight * 0.6;
      setProgress(total > 0 ? Math.max(0, Math.min(1, -r.top / total)) : 1);
      let cur = '';
      for (const h of heads) {
        const e = document.getElementById(h.id);
        if (e && e.getBoundingClientRect().top < 120) cur = h.id;
      }
      setActive(cur);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [heads, text]);

  if (!m || !c) return <Navigate to="/modules" replace />;
  const { prev, next } = chapterNeighbors(m, c.id);
  const done = (state.chaptersRead[m.id] ?? []).includes(c.id);

  const toggleSize = (v: boolean) => {
    setBig(v);
    try {
      localStorage.setItem('akademia:reader', v ? 'lg' : 'sm');
    } catch {
      /* ignore */
    }
  };

  const markRead = async () => {
    try {
      const result = await chapterRead(m.id, c.id);
      if (result) {
        setGained(result.xp);
        fireConfetti(false);
      }
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'Impossible d’enregistrer ce chapitre.');
    }
  };

  return (
    <div>
      {/* Barre de progression de lecture en haut */}
      <div className="fixed inset-x-0 top-0 z-50 h-1.5 bg-transparent lg:pl-64">
        <div
          className="h-full rounded-r-full bg-brand transition-[width]"
          style={{ width: `${progress * 100}%` }}
        />
      </div>

      <div className="mb-4 flex items-center justify-between gap-2">
        <Link to={`/m/${m.id}`} className="btn btn-soft min-w-0 max-w-full !px-3.5 !py-1.5 text-xs">
          <ArrowLeft size={15} className="shrink-0" />
          <span className="truncate">{m.title}</span>
        </Link>
        <div
          className="flex shrink-0 items-center gap-1 rounded-full bg-card px-2 py-1 shadow-sm"
          role="group"
          aria-label="Taille du texte"
        >
          <button
            type="button"
            className="btn btn-ghost !p-1.5"
            onClick={() => toggleSize(false)}
            aria-label="Texte plus petit"
          >
            <Minus size={15} />
          </button>
          <span className="px-1 text-xs font-extrabold text-muted">Aa</span>
          <button
            type="button"
            className="btn btn-ghost !p-1.5"
            onClick={() => toggleSize(true)}
            aria-label="Texte plus grand"
          >
            <Plus size={15} />
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_240px] lg:gap-8">
        <article className="min-w-0">
          <header className="card mb-5 p-4 sm:mb-6 sm:p-6">
            <span
              className="inline-block rounded-full px-3 py-0.5 text-xs font-extrabold uppercase tracking-wider text-white"
              style={{ background: m.color }}
            >
              Chapitre {c.number} · {c.minutes} min de lecture
            </span>
            <h1 className="h-display mt-2 break-words text-2xl sm:text-3xl lg:text-4xl">{renderWithAnimatedEmojis(c.title)}</h1>
            <p className="mt-1.5 text-sm font-semibold text-muted sm:text-base">{renderWithAnimatedEmojis(c.summary)}</p>
          </header>

          {heads.length > 2 && (
            <details className="card mb-4 p-4 lg:hidden">
              <summary className="cursor-pointer select-none text-sm font-extrabold text-ink">
                Dans ce chapitre ({heads.length} sections)
              </summary>
              <ul className="mt-3 space-y-1 border-l-2 border-line">
                {heads.map((h) => (
                  <li key={h.id}>
                    <a
                      href={`#${h.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        (e.currentTarget.closest('details') as HTMLDetailsElement | null)?.removeAttribute('open');
                        document.getElementById(h.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      className={cn(
                        '-ml-0.5 block border-l-2 border-transparent py-1.5 pr-2 text-xs font-semibold leading-snug text-muted',
                        h.level === 3 ? 'pl-5' : 'pl-3',
                      )}
                    >
                      {h.text}
                    </a>
                  </li>
                ))}
              </ul>
            </details>
          )}

          <div ref={body} className={cn('card px-3.5 py-4 sm:p-8', big ? 'reader-lg' : 'reader-sm')}>
            {text === null ? <Spinner /> : <Course text={text} />}
          </div>

          {text !== null && (
            <div className="card relative mt-6 overflow-hidden p-6 text-center">
              {done || gained !== null ? (
                <div className="relative z-10 flex flex-col items-center">
                  {gained !== null && <ConfettiBackdrop />}
                  <HexStarMedal size={56} />
                  <Mascot mood="excited" eyelashes size={130} className="-my-2" />
                  <p className="h-display text-2xl font-extrabold text-good">
                    Chapitre validé{gained ? ` · +${gained} XP !` : ' !'}
                  </p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2.5">
                    {m.features.quiz && (
                      <Link to={`/m/${m.id}/qcm?chap=${c.id}`} className="btn btn-soft">
                        <Tasks size={16} /> Teste-toi sur ce chapitre
                      </Link>
                    )}
                    {next && (
                      <Link to={`/m/${m.id}/lire/${next.id}`} className="btn btn-primary">
                        Chapitre suivant <ArrowRight size={16} />
                      </Link>
                    )}
                    {!next && (
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => nav(`/m/${m.id}`)}
                      >
                        Retour au module
                      </button>
                    )}
                  </div>
                  <StarRatingPrompt moduleId={m.id} type="chapter" itemId={c.id} />
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  <Mascot mood="happy" size={115} className="-mt-2" />
                  <p className="font-display text-lg font-extrabold text-ink">
                    Tu as terminé la lecture de ce chapitre ?
                  </p>
                  <button type="button" className="btn btn-good btn-lg mt-3" onClick={markRead}>
                    <Check size={18} /> Marquer comme lu (+25 XP)
                  </button>
                </div>
              )}
            </div>
          )}

          <nav className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-between sm:gap-3">
            {prev ? (
              <Link to={`/m/${m.id}/lire/${prev.id}`} className="btn btn-soft min-w-0 justify-start sm:max-w-[48%]">
                <ArrowLeft size={16} className="shrink-0" />
                <span className="truncate">{prev.number} {prev.title}</span>
              </Link>
            ) : (
              <span className="hidden sm:block" />
            )}
            {next ? (
              <Link to={`/m/${m.id}/lire/${next.id}`} className="btn btn-soft min-w-0 justify-between sm:max-w-[48%] sm:justify-end">
                <span className="truncate">{next.number} {next.title}</span>
                <ArrowRight size={16} className="shrink-0" />
              </Link>
            ) : (
              <span className="hidden sm:block" />
            )}
          </nav>
        </article>

        <aside className="hidden lg:block">
          <div className="card sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto p-4">
            <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-muted">
              Dans ce chapitre
            </p>
            <ul className="space-y-1 border-l-2 border-line">
              {heads.map((h) => (
                <li key={h.id}>
                  <a
                    href={`#${h.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      document
                        .getElementById(h.id)
                        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    className={cn(
                      '-ml-0.5 block border-l-2 py-1 pr-2 text-xs leading-snug transition',
                      h.level === 3 ? 'pl-5' : 'pl-3',
                      active === h.id
                        ? 'border-brand font-extrabold text-brand'
                        : 'border-transparent font-semibold text-muted hover:text-ink',
                    )}
                  >
                    {h.text}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
