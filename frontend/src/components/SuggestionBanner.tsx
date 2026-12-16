import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { TeamAvatar } from '@/components/TeamAvatar';
import { fetchFeedbackEnabled, fetchPublicIdeas, PublicIdea, sendSuggestion, SuggestionError, voteIdea } from '@/lib/feedbackApi';
import {
  BANNER_CTA, BANNER_CTA_SHORT, BANNER_LINES, BANNER_THANKS, MAX_MESSAGE, MIN_MESSAGE, SUGGESTION_CATEGORIES,
  TEAM, modalIntro, thanksMessage, type SuggestionCategory,
} from '@/lib/team';
import { useAuth } from '@/state/AuthContext';
import { cn } from '@/lib/utils';

const POLL_MS = 60_000;
const ROTATE_MS = 9_000;

// Bandeau permanent « Équipe Akademia » : invite chaque visiteur à proposer une amélioration.
// L'administrateur peut le désactiver depuis le Centre de contrôle (section Suggestions).
export default function SuggestionBanner() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const [enabled, setEnabled] = useState(false);
  const [open, setOpen] = useState(false);
  const [thanked, setThanked] = useState(false);
  const [line, setLine] = useState(0);
  const [fading, setFading] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    let alive = true;
    const refresh = async () => {
      if (document.hidden) return;
      const on = await fetchFeedbackEnabled();
      if (alive) setEnabled(on);
    };
    void refresh();
    const id = window.setInterval(() => void refresh(), POLL_MS);
    const onVisible = () => { if (!document.hidden) void refresh(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { alive = false; window.clearInterval(id); document.removeEventListener('visibilitychange', onVisible); };
  }, []);

  // Les phrases tournent doucement, sauf si la personne préfère moins d'animations ou survole le bandeau.
  useEffect(() => {
    if (!enabled || paused || thanked) return undefined;
    if (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const id = window.setInterval(() => {
      setFading(true);
      window.setTimeout(() => { setLine((n) => (n + 1) % BANNER_LINES.length); setFading(false); }, 260);
    }, ROTATE_MS);
    return () => window.clearInterval(id);
  }, [enabled, paused, thanked]);

  // Le Centre de contrôle est réservé à l'administrateur : pas de bandeau là-bas.
  if (!enabled || pathname.startsWith('/centre')) return null;

  const text = thanked ? BANNER_THANKS : BANNER_LINES[line];
  return (
    <>
      <section
        aria-label="Boîte à idées de l’équipe Akademia"
        className="relative z-30 w-full bg-gradient-to-r from-brand to-brand-deep text-white"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-3 py-2 sm:px-4">
          <TeamAvatar size={38} ringed className="hidden sm:inline-grid" />
          <TeamAvatar size={32} ringed className="sm:hidden" />
          <p className={cn('min-w-0 flex-1 text-[13px] font-bold leading-snug transition-opacity duration-200 sm:text-sm', fading ? 'opacity-0' : 'opacity-100')}>
            <span className="mr-1.5 hidden font-extrabold uppercase tracking-wide opacity-90 md:inline">{TEAM.name}</span>
            {text}
          </p>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="shrink-0 rounded-full bg-white px-3.5 py-1.5 text-xs font-extrabold text-brand-deep shadow-[0_3px_0_0_rgba(0,0,0,.18)] transition hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:translate-y-px active:shadow-none sm:px-4 sm:text-sm"
          >
            <span className="sm:hidden">{BANNER_CTA_SHORT}</span>
            <span className="hidden sm:inline">{BANNER_CTA}</span>
          </button>
        </div>
      </section>
      {open && (
        <SuggestionDialog
          username={user?.username ?? null}
          signedIn={Boolean(user)}
          onClose={() => setOpen(false)}
          onSent={() => setThanked(true)}
        />
      )}
    </>
  );
}

function SuggestionDialog({ username, signedIn, onClose, onSent }: { username: string | null; signedIn: boolean; onClose: () => void; onSent: () => void }) {
  const { pathname } = useLocation();
  const [view, setView] = useState<'form' | 'browse'>('form');
  const [category, setCategory] = useState<SuggestionCategory>('idee');
  const [message, setMessage] = useState('');
  const [contact, setContact] = useState('');
  const [trap, setTrap] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    area.current?.focus();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab' && panel.current) {
        const focusable = panel.current.querySelectorAll<HTMLElement>('button, textarea, input:not([tabindex="-1"]), [href]');
        if (!focusable.length) return;
        const first = focusable[0]; const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = previous; window.removeEventListener('keydown', onKey); };
  }, [onClose]);

  const length = message.trim().length;
  const ready = length >= MIN_MESSAGE && !busy;

  const submit = useCallback(async (e: FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    setBusy(true);
    setError('');
    try {
      await sendSuggestion({ message: message.trim(), category, contact: signedIn ? undefined : contact.trim() || undefined, path: pathname, website: trap });
      setDone(true);
      onSent();
    } catch (err) {
      setError(err instanceof SuggestionError ? err.message : 'Oups, l’envoi n’a pas fonctionné. Réessayez dans un instant.');
    } finally {
      setBusy(false);
    }
  }, [ready, message, category, contact, signedIn, pathname, trap, onSent]);

  const again = () => { setDone(false); setMessage(''); setCategory('idee'); };

  return (
    <div
      className="fixed inset-0 z-[150] flex overflow-y-auto bg-night/60 p-3 backdrop-blur-sm sm:p-4"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby="idea-title" className="m-auto w-full max-w-lg animate-pop overflow-hidden rounded-3xl bg-card text-ink shadow-pop">
        <div className="flex items-center gap-3 bg-gradient-to-r from-brand to-brand-deep px-5 py-4 text-white">
          <TeamAvatar size={52} ringed />
          <div className="min-w-0 flex-1">
            <div className="text-xs font-extrabold uppercase tracking-wider opacity-90">{TEAM.name}</div>
            <h2 id="idea-title" className="h-display text-xl leading-tight sm:text-2xl">
              {done ? 'Merci, vraiment !' : 'Dites-nous comment rendre Akademia meilleure'}
            </h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Fermer" className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-xl font-bold hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">×</button>
        </div>

        {!done && (
          <div className="flex gap-1 border-b-2 border-line px-4 pt-3 sm:px-5">
            <button
              type="button"
              onClick={() => setView('form')}
              className={cn('rounded-t-xl px-3.5 py-2 text-sm font-extrabold transition-colors', view === 'form' ? 'bg-soft text-brand' : 'text-muted hover:text-ink')}
            >
              Proposer une idée
            </button>
            <button
              type="button"
              onClick={() => setView('browse')}
              className={cn('rounded-t-xl px-3.5 py-2 text-sm font-extrabold transition-colors', view === 'browse' ? 'bg-soft text-brand' : 'text-muted hover:text-ink')}
            >
              Voir les idées des autres
            </button>
          </div>
        )}

        {done ? (
          <div className="p-5 sm:p-6">
            <p className="text-base font-bold leading-relaxed">{thanksMessage(username)}</p>
            <p className="mt-3 text-sm font-extrabold text-brand">{TEAM.signature}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <button type="button" onClick={again} className="btn btn-primary">Proposer une autre idée</button>
              <button type="button" onClick={onClose} className="btn btn-soft">Fermer</button>
            </div>
          </div>
        ) : view === 'browse' ? (
          <IdeaBrowser signedIn={signedIn} />
        ) : (
          <form onSubmit={(e) => void submit(e)} className="space-y-4 p-5 sm:p-6">
            <p className="text-sm font-semibold leading-relaxed text-muted">{modalIntro(username)}</p>

            <fieldset>
              <legend className="mb-2 text-xs font-extrabold uppercase tracking-wide text-muted">Votre message concerne…</legend>
              <div className="grid grid-cols-2 gap-2">
                {SUGGESTION_CATEGORIES.map((c) => (
                  <label
                    key={c.id}
                    className={cn('flex cursor-pointer flex-col rounded-2xl border-2 px-3 py-2 transition-colors focus-within:outline focus-within:outline-2 focus-within:outline-brand',
                      category === c.id ? 'border-brand bg-brand/10' : 'border-line hover:bg-soft')}
                  >
                    <input type="radio" name="idea-category" value={c.id} checked={category === c.id} onChange={() => setCategory(c.id)} className="sr-only" />
                    <span className="text-sm font-extrabold"><span aria-hidden="true">{c.emoji}</span> {c.label}</span>
                    <span className="text-[11px] font-semibold leading-tight text-muted">{c.hint}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div>
              <label htmlFor="idea-message" className="mb-1.5 block text-xs font-extrabold uppercase tracking-wide text-muted">Votre idée, avec vos mots</label>
              <textarea
                id="idea-message"
                ref={area}
                value={message}
                onChange={(e) => setMessage(e.target.value.slice(0, MAX_MESSAGE))}
                rows={5}
                placeholder="Par exemple : « J’aimerais pouvoir… »"
                className="w-full resize-y rounded-2xl border-2 border-line bg-soft/50 px-3.5 py-2.5 text-sm font-semibold text-ink outline-none focus:border-brand"
              />
              <div className="mt-1 flex justify-between text-[11px] font-bold text-muted">
                <span>{length > 0 && length < MIN_MESSAGE ? `Encore ${MIN_MESSAGE - length} caractère${MIN_MESSAGE - length > 1 ? 's' : ''}, on a hâte de vous lire.` : 'Même deux lignes nous aident beaucoup.'}</span>
                <span>{message.length}/{MAX_MESSAGE}</span>
              </div>
            </div>

            {signedIn ? (
              <p className="rounded-2xl bg-soft px-3.5 py-2.5 text-xs font-bold text-muted">
                Vous écrivez en tant que <span className="text-ink">{username}</span>. Si votre idée nous inspire, on vous répond directement dans vos notifications.
              </p>
            ) : (
              <div>
                <label htmlFor="idea-contact" className="mb-1.5 block text-xs font-extrabold uppercase tracking-wide text-muted">Votre e-mail (facultatif)</label>
                <input id="idea-contact" type="email" inputMode="email" autoComplete="email" value={contact} onChange={(e) => setContact(e.target.value)} placeholder="Pour qu’on puisse vous répondre"
                  className="w-full rounded-2xl border-2 border-line bg-soft/50 px-3.5 py-2 text-sm font-semibold text-ink outline-none focus:border-brand" />
              </div>
            )}

            {/* Champ piège : invisible pour les humains, les robots le remplissent. */}
            <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
              <label>Site web<input type="text" tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} /></label>
            </div>

            {error && <p role="alert" className="rounded-2xl border-2 border-bad/40 bg-bad/10 px-3.5 py-2.5 text-sm font-bold text-bad">{error}</p>}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-extrabold text-brand">{TEAM.signature}</span>
              <div className="flex gap-2">
                <button type="button" onClick={onClose} className="btn btn-soft">Plus tard</button>
                <button type="submit" disabled={!ready} className="btn btn-primary disabled:cursor-not-allowed disabled:opacity-60">{busy ? 'Envoi…' : 'Envoyer mon idée'}</button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

const STATUS_LABEL: Record<PublicIdea['status'], { label: string; className: string }> = {
  new: { label: 'Nouveau', className: 'bg-soft text-muted' },
  read: { label: 'Lu par l’équipe', className: 'bg-soft text-muted' },
  planned: { label: 'Prévu bientôt', className: 'bg-brand/10 text-brand' },
  done: { label: 'Réalisé 🎉', className: 'bg-good/10 text-good' },
};

function IdeaBrowser({ signedIn }: { signedIn: boolean }) {
  const [ideas, setIdeas] = useState<PublicIdea[] | null>(null);
  const [error, setError] = useState('');
  const [votingId, setVotingId] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void fetchPublicIdeas().then((list) => { if (alive) setIdeas(list); });
    return () => { alive = false; };
  }, []);

  const vote = useCallback(async (id: string) => {
    if (!signedIn) { setError('Connectez-vous pour dire « moi aussi ».'); return; }
    setVotingId(id);
    setError('');
    try {
      const { votes, mine } = await voteIdea(id);
      setIdeas((prev) => prev?.map((it) => (it.id === id ? { ...it, votes, mine } : it)) ?? prev);
    } catch (err) {
      setError(err instanceof SuggestionError ? err.message : 'Oups, le vote n’a pas été pris en compte.');
    } finally {
      setVotingId(null);
    }
  }, [signedIn]);

  return (
    <div className="max-h-[70vh] overflow-y-auto p-5 sm:p-6">
      <p className="mb-3 text-sm font-semibold leading-relaxed text-muted">
        Les idées et améliorations proposées par d’autres élèves. Dites « moi aussi » sur celles qui vous parlent : ça nous aide à savoir ce qui compte vraiment.
      </p>
      {error && <p role="alert" className="mb-3 rounded-2xl border-2 border-bad/40 bg-bad/10 px-3.5 py-2.5 text-sm font-bold text-bad">{error}</p>}
      {ideas === null ? (
        <p className="text-sm font-semibold text-muted">Chargement…</p>
      ) : ideas.length === 0 ? (
        <p className="rounded-2xl bg-soft px-3.5 py-3 text-sm font-semibold text-muted">Aucune idée publiée pour l’instant. Soyez la première personne à en proposer une !</p>
      ) : (
        <ul className="space-y-2.5">
          {ideas.map((idea) => {
            const status = STATUS_LABEL[idea.status];
            return (
              <li key={idea.id} className="rounded-2xl border-2 border-line px-3.5 py-3">
                <p className="text-sm font-semibold leading-relaxed text-ink">{idea.message}</p>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-muted">
                    <span>{idea.username}</span>
                    <span aria-hidden="true">·</span>
                    <span className={cn('rounded-full px-2 py-0.5', status.className)}>{status.label}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void vote(idea.id)}
                    disabled={votingId === idea.id}
                    className={cn('shrink-0 rounded-full border-2 px-3 py-1 text-xs font-extrabold transition-colors disabled:cursor-not-allowed disabled:opacity-60',
                      idea.mine ? 'border-brand bg-brand/10 text-brand' : 'border-line text-muted hover:border-brand hover:text-brand')}
                  >
                    👍 Moi aussi {idea.votes > 0 && `· ${idea.votes}`}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
