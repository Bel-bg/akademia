import { Children, isValidElement, ReactNode, useMemo } from 'react';
import ReactMarkdown, { type Options as ReactMarkdownOptions } from 'react-markdown';
import rehypeKatex from 'rehype-katex';
import rehypeRaw from 'rehype-raw';
import rehypeSlug from 'rehype-slug';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import 'katex/dist/katex.min.css';
import { AlertTriangle, Bookmark, GraduationHat, Sparkles } from '@getpapillon/papicons';
import { Mascot, MascotMood } from './Mascot';
import { AnimatedEmoji, renderWithAnimatedEmojis } from './AnimatedEmoji';
import { rehypeAnimatedEmoji } from './rehypeAnimatedEmoji';

const KINDS = {
  retenir: {
    label: 'À retenir',
    icon: Bookmark,
    mood: 'happy' as MascotMood,
    cls: 'border-brand/35 bg-soft/75 pattern-dots',
    badgeCls: 'bg-brand text-white',
  },
  exemple: {
    label: 'Exemple concret',
    icon: Sparkles,
    mood: 'wink' as MascotMood,
    cls: 'border-amber-400/45 bg-amber-50/80 pattern-grid dark:border-amber-400/30 dark:bg-amber-400/10',
    badgeCls: 'bg-amber-500 text-white',
  },
  attention: {
    label: 'Attention / Piège',
    icon: AlertTriangle,
    mood: 'surprised' as MascotMood,
    cls: 'border-bad/35 bg-bad/10 pattern-dots',
    badgeCls: 'bg-bad text-white',
  },
  examen: {
    label: "Pour l'examen",
    icon: GraduationHat,
    mood: 'proud' as MascotMood,
    cls: 'border-good/40 bg-good/10 pattern-grid',
    badgeCls: 'bg-good text-white',
  },
} as const;
type Kind = keyof typeof KINDS;

type Seg = { type: 'md'; text: string } | { type: 'callout'; kind: Kind; title: string; body: string };

function split(md: string): Seg[] {
  const lines = md.split('\n');
  const out: Seg[] = [];
  let buf: string[] = [];
  let i = 0;
  const flush = () => {
    if (buf.length) out.push({ type: 'md', text: buf.join('\n') });
    buf = [];
  };
  while (i < lines.length) {
    const m = lines[i].match(/^:::(retenir|exemple|attention|examen)\s*(.*)$/);
    if (m) {
      flush();
      const body: string[] = [];
      i++;
      while (i < lines.length && lines[i].trim() !== ':::') body.push(lines[i++]);
      out.push({ type: 'callout', kind: m[1] as Kind, title: m[2].trim(), body: body.join('\n') });
      i++;
    } else buf.push(lines[i++]);
  }
  flush();
  return out;
}

type PluginSet = {
  remark: NonNullable<ReactMarkdownOptions['remarkPlugins']>;
  rehype: NonNullable<ReactMarkdownOptions['rehypePlugins']>;
};

const coursePlugins: PluginSet = {
  remark: [remarkGfm, remarkMath],
  rehype: [rehypeRaw, rehypeSlug, [rehypeKatex, { strict: false }], rehypeAnimatedEmoji],
};

// Dans les quiz/cartes/questions rapides (PHP, Bash), `$var` sans backticks ne doit pas être pris pour du LaTeX inline.
const inlinePlugins: PluginSet = {
  remark: [remarkGfm, [remarkMath, { singleDollarTextMath: false }]],
  rehype: [rehypeRaw, rehypeSlug, [rehypeKatex, { strict: false }], rehypeAnimatedEmoji],
};

/**
 * remark-math traite `$$...$$` sur une seule ligne comme du math inline.
 * On le déploie en bloc multiligne (hors blocs de code) pour obtenir un vrai rendu `displayMode`.
 */
function normalizeDisplayMath(md: string): string {
  const lines = md.split('\n');
  let inFence = false;
  const out: string[] = [];
  for (const line of lines) {
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence;
      out.push(line);
      continue;
    }
    if (!inFence) {
      const m = line.match(/^(\s*)\$\$(.+?)\$\$\s*$/);
      if (m && !m[2].includes('$$')) {
        out.push(`${m[1]}$$`, `${m[1]}${m[2].trim()}`, `${m[1]}$$`);
        continue;
      }
    }
    out.push(line);
  }
  return out.join('\n');
}

function Md({ text, plugins = coursePlugins }: { text: string; plugins?: PluginSet }) {
  const normalized = useMemo(() => normalizeDisplayMath(text), [text]);
  return (
    <ReactMarkdown
      remarkPlugins={plugins.remark}
      rehypePlugins={plugins.rehype}
      components={{
        span: ({ node, ...props }) => {
          const raw = props as Record<string, any>;
          const emoji = raw['data-emoji'] || raw['dataEmoji'];
          if (emoji) {
            return <AnimatedEmoji emoji={emoji} />;
          }
          return <span {...props} />;
        },
        table: ({ children }) => (
          <div className="my-4 max-w-full overflow-x-auto rounded-2xl border border-line bg-card shadow-sm sm:my-5">
            <table>{children}</table>
          </div>
        ),
        img: ({ src, alt }) => (
          <figure className="my-5">
            <img src={src} alt={alt ?? ''} loading="lazy" className="!my-0 mx-auto w-full max-w-[640px]" />
            {alt && <figcaption className="mt-2 text-center text-xs font-bold text-muted">{alt}</figcaption>}
          </figure>
        ),
        a: ({ href, children }) => (
          <a href={href} target={href?.startsWith('http') ? '_blank' : undefined} rel="noreferrer">
            {children}
          </a>
        ),
      }}
    >
      {normalized}
    </ReactMarkdown>
  );
}

/**
 * Rendu d'un chapitre : Markdown + Cadres d'apprentissage illustrés
 * (:::retenir, :::exemple, :::attention, :::examen) avec motif de fond, icône Papicons et mini-mascotte.
 */
export function Course({ text }: { text: string }) {
  const segs = useMemo(() => split(text), [text]);
  return (
    <div className="prose-k">
      {segs.map((s, i) =>
        s.type === 'md' ? (
          <Md key={i} text={s.text} />
        ) : (
          <aside
            key={i}
            className={`my-5 relative overflow-hidden rounded-2xl border-2 p-3.5 shadow-sm sm:my-6 sm:rounded-3xl sm:p-5 ${KINDS[s.kind].cls}`}
          >
            <div className="mb-2 flex items-start justify-between gap-2 sm:items-center sm:gap-3">
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                <span
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wide shadow-sm sm:px-3 sm:text-xs ${KINDS[s.kind].badgeCls}`}
                >
                  {(() => {
                    const I = KINDS[s.kind].icon;
                    return <I size={15} />;
                  })()}
                  {KINDS[s.kind].label}
                </span>
                {s.title && (
                  <span className="font-display text-sm font-extrabold text-ink sm:text-base">{renderWithAnimatedEmojis(s.title)}</span>
                )}
              </div>
              <Mascot mood={KINDS[s.kind].mood} size={40} animate={false} className="-my-1 hidden shrink-0 sm:block" />
            </div>

            <div className="min-w-0 text-ink [&>*:first-child]:mt-1 [&>*:last-child]:mb-0 [&_ol]:my-2 [&_p]:my-2 [&_ul]:my-2">
              <Md text={s.body} />
            </div>
          </aside>
        ),
      )}
    </div>
  );
}

/** Rendu inline léger (énoncés, cartes mémoire, corrigés). */
export function Inline({ text, className }: { text: string; className?: string }) {
  return (
    <div className={`prose-k !text-[inherit] [&_p]:my-1.5 [&_ul]:my-1.5 ${className ?? ''}`}>
      <Md text={text} plugins={inlinePlugins} />
    </div>
  );
}

/** Corrigés d'épreuve : bloc de code (SQL/PL-SQL) en tête, puis explications à puces « - ». */
const CODE_START = /^(SELECT|INSERT|UPDATE|DELETE|CREATE|ALTER|DROP|DECLARE|BEGIN|SET|ACCEPT|EXEC|WITH|COMMIT|--)/i;

function InlineCode({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, index) =>
        part.startsWith('`') && part.endsWith('`') && part.length > 2 ? (
          <code key={index} className="rounded bg-soft px-1.5 py-0.5 font-mono text-[0.9em]">{part.slice(1, -1)}</code>
        ) : part.startsWith('**') && part.endsWith('**') && part.length > 4 ? (
          <strong key={index}>{renderWithAnimatedEmojis(part.slice(2, -2))}</strong>
        ) : (
          <span key={index}>{renderWithAnimatedEmojis(part)}</span>
        ),
      )}
    </>
  );
}

function renderAnswerText(raw: string[], keyPrefix: string): ReactNode[] {
  const lines = raw.map((line) => line.trim()).filter(Boolean);
  const items: ReactNode[] = [];
  let bullets: string[] = [];
  const flush = () => {
    if (!bullets.length) return;
    items.push(
      <ul key={`${keyPrefix}-list-${items.length}`} className="my-1.5 list-disc space-y-1 pl-5 marker:text-accent">
        {bullets.map((bullet, index) => <li key={index}><InlineCode text={bullet} /></li>)}
      </ul>,
    );
    bullets = [];
  };

  for (const line of lines) {
    if (line.startsWith('- ')) bullets.push(line.slice(2));
    else {
      flush();
      items.push(<p key={`${keyPrefix}-p-${items.length}`} className="my-1.5"><InlineCode text={line} /></p>);
    }
  }
  flush();
  return items;
}

const ANSWER_PRE = 'my-1.5 overflow-x-auto rounded-2xl border border-line bg-[#141B2D] p-3.5 font-mono text-[12.5px] leading-relaxed text-slate-100 shadow-card';

export function AnswerText({ text }: { text: string }) {
  const clean = text.replace(/\r/g, '');
  if (clean.includes('```')) {
    const output: ReactNode[] = [];
    clean.split(/```[a-zA-Z]*\n?/).forEach((segment, index) => {
      if (index % 2 === 1) {
        output.push(<pre key={`code-${index}`} className={ANSWER_PRE}><code>{segment.replace(/\s+$/, '')}</code></pre>);
      } else if (segment.trim()) {
        output.push(...renderAnswerText(segment.split('\n'), `text-${index}`));
      }
    });
    return <div className="text-[14.5px] leading-relaxed">{output}</div>;
  }

  const raw = clean.split('\n');
  const firstBullet = raw.findIndex((l) => l.startsWith('- '));
  const head = (firstBullet === -1 ? raw : raw.slice(0, firstBullet)).join('\n').replace(/\s+$/, '');
  const isCode = CODE_START.test(head.trimStart());
  const rest = isCode ? (firstBullet === -1 ? [] : raw.slice(firstBullet)) : raw;

  return (
    <div className="text-[14.5px] leading-relaxed">
      {isCode && (
        <pre className={ANSWER_PRE}>
          <code>{head}</code>
        </pre>
      )}
      {renderAnswerText(rest, 'answer')}
    </div>
  );
}

export function textOf(node: ReactNode): string {
  return Children.toArray(node)
    .map((c) =>
      typeof c === 'string'
        ? c
        : isValidElement(c)
          ? textOf((c.props as { children?: ReactNode }).children)
          : '',
    )
    .join('');
}
