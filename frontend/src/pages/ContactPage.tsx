import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, GraduationHat, Sparkles, TextBubble } from '@getpapillon/papicons';
import { Mascot } from '@/components/Mascot';
import ModeToggle from '@/components/ModeToggle';
import { FourPointStar } from '@/components/Decor';
import { useAuth } from '@/state/AuthContext';
import { cn } from '@/lib/utils';

type DevProfile = {
  name: string;
  role: string;
  tagline: string;
  portfolio: string;
  portfolioLabel: string;
  color: string;
  mood: 'proud' | 'excited';
};

type PhoneChannel = {
  id: string;
  label: string;
  owner: string;
  number: string;
  mail: string;
  note: string;
};

const DEVELOPERS: DevProfile[] = [
  {
    name: 'Miracle',
    role: 'Co-créateur & Développeur',
    tagline:
      'Miracle LOHOUNME : développeur autodidacte et entrepreneur. Je transforme les idées en plateformes, sites et applications utilisés par de vraies entreprises.',
    portfolio: 'https://miracle-do.github.io/Portfolio',
    portfolioLabel: 'miracle-do.github.io/Portfolio',
    color: '#1D6FFF',
    mood: 'proud',
  },
  {
    name: 'Belmonde',
    role: 'Co-créateur & Développeur',
    tagline:
      'Architecte logiciel et créateur d’expériences interactives: Interfaces mobile, applis cross-plateforme, défis pédagogiques et back-end.',
    portfolio: 'https://beldev08.vercel.app/',
    portfolioLabel: 'beldev08.vercel.app',
    color: '#7C3AED',
    mood: 'excited',
  },
];

// Numéros de téléphone par canal : remplace les valeurs par tes numéros réels si besoin.
const PHONE_CHANNELS: PhoneChannel[] = [
  {
    id: 'miracle-direct',
    label: 'Ligne directe · Miracle',
    owner: 'Appels & WhatsApp',
    number: '+229 90 82 12 82',
    mail: 'miraclelohounme@gmail.com',
    note: 'Support technique, cours, TP terminal/SQL et bugs.',
  },
  {
    id: 'belmonde-direct',
    label: 'Ligne directe · Belmonde',
    owner: 'Appels & WhatsApp',
    number: '+229 01 40 76 96 28',
    mail: 'belmondefio@gmail.com',
    note: 'Questions sur la plateforme, suggestions et retours UI.',
  },
];

function ExternalLinkIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path d="M11 4h5v5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M9 11L16 4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M15 12v3a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function PhoneIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5 shrink-0" aria-hidden="true">
      <path
        d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.58 2.81.7A2 2 0 0 1 22 16.92Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function ContactPage() {
  const { user } = useAuth();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyPhone = async (id: string, number: string) => {
    try {
      await navigator.clipboard.writeText(number);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((cur) => (cur === id ? null : cur));
      }, 1800);
    } catch {
      /* ignore clipboard error on unsupported browsers */
    }
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-bg text-ink">
      {/* Barre du haut */}
      <header className="sticky top-0 z-40 border-b border-line/70 bg-bg/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Link to="/bienvenue" className="flex items-center gap-2">
            <Mascot size={34} animate={false} />
            <span className="h-display text-xl">Akademia</span>
          </Link>
          <div className="flex items-center gap-2">
            <ModeToggle />
            <Link to="/bienvenue" className="btn btn-soft max-sm:!hidden">
              <ArrowLeft size={16} /> Retour
            </Link>
            <Link to={user ? '/' : '/connexion?mode=up'} className="btn btn-primary whitespace-nowrap">
              {user ? 'Tableau de bord' : 'S’inscrire'}
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:space-y-10 sm:py-12">
        {/* ==================== HERO : POURQUOI AKADEMIA A ÉTÉ CRÉÉ ==================== */}
        <section className="relative overflow-hidden rounded-3xl bg-brand p-6 text-white shadow-pop sm:rounded-4xl sm:p-9">
          <FourPointStar size={26} color="rgb(255 255 255 / 0.22)" className="pointer-events-none absolute right-7 top-6" />
          <FourPointStar size={16} color="rgb(255 255 255 / 0.16)" className="pointer-events-none absolute bottom-6 left-7" />

          <div className="relative z-10 grid items-center gap-6 sm:grid-cols-[auto_minmax(0,1fr)]">
            <div className="mx-auto shrink-0 sm:mx-0">
              <Mascot mood="happy" graduationCap size={120} />
            </div>

            <div className="min-w-0 text-center sm:text-left">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-white backdrop-blur-sm">
                <GraduationHat size={15} />
                <span>Né sur le campus · ENEAM</span>
              </span>
              <h1 className="h-display mt-3 text-3xl leading-tight sm:text-4xl">
                Pourquoi nous avons créé Akademia
              </h1>
              <p className="mt-3 text-sm font-semibold leading-relaxed text-white/95 sm:text-base">
                À l’ENEAM, beaucoup d’étudiants galèrent avec des supports de cours éparpillés, des polycopiés pas toujours clairs et le stress juste avant les partiels. Nous avons lancé Akademia pour rassembler les modules du cursus au même endroit et transformer les révisions en un parcours simple, pratique et motivant.
              </p>
              <p className="mt-2.5 text-xs font-bold text-white/85 sm:text-sm">
                Fiches synthétiques, QCM intelligents, TP guidés sur console, missions secrètes et défis entre filières : tout est pensé pour aider chaque étudiant à progresser à son rythme et réussir ses examens.
              </p>
            </div>
          </div>
        </section>

        {/* ==================== LES DEUX DÉVELOPPEURS ==================== */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="h-display mt-2 text-2xl sm:text-3xl">L'équipe Akademia</h2>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {DEVELOPERS.map((dev) => (
              <article
                key={dev.name}
                className="card flex h-full min-w-0 flex-col justify-between gap-5 border-2 border-line/70 p-5 transition hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-pop sm:p-6"
              >
                <div className="flex min-w-0 items-start gap-4">
                  <div
                    className="flex h-16 w-16 shrink-0 items-center justify-center rounded-3xl text-white shadow-sm"
                    style={{ background: dev.color }}
                  >
                    <Mascot mood={dev.mood} size={54} color={dev.color} animate={false} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="h-display text-2xl text-ink">{dev.name}</h3>
                    <div className="mt-0.5 text-xs font-extrabold uppercase tracking-wide text-brand">
                      {dev.role}
                    </div>
                    <p className="mt-2 text-sm font-semibold leading-relaxed text-muted">
                      {dev.tagline}
                    </p>
                  </div>
                </div>

                <a
                  href={dev.portfolio}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary w-full justify-between px-4 py-3 text-sm"
                >
                  <span className="truncate">En savoir plus</span>
                  <ExternalLinkIcon />
                </a>
              </article>
            ))}
          </div>
        </section>

        {/* ==================== NUMÉROS DE TÉLÉPHONE & LIGNES DE CONTACT ==================== */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-soft px-3 py-1 text-[11px] font-black uppercase tracking-wider text-brand">
                <TextBubble size={13} /> Joindre l’équipe
              </span>
              <h2 className="h-display mt-2 text-2xl sm:text-3xl">Numéros de téléphone</h2>
            </div>
            <p className="text-xs font-bold text-muted sm:text-sm">
              Une question, un bug à signaler ou un sujet d’examen à partager ?
            </p>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            {PHONE_CHANNELS.map((ch) => {
              const copied = copiedId === ch.id;
              return (
                <div
                  key={ch.id}
                  className="card flex h-full min-w-0 flex-col justify-between gap-4 p-4 sm:p-5"
                >
                  <div className="flex min-w-0 items-start gap-3.5">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-soft text-brand">
                      <PhoneIcon />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-display text-base font-extrabold text-ink">
                        {ch.label}
                      </div>
                      <div className="text-[11px] font-extrabold uppercase tracking-wide text-brand">
                        {ch.owner}
                      </div>
                      <p className="mt-1.5 text-xs font-semibold leading-relaxed text-muted">
                        {ch.note}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line/70 bg-bg px-3.5 py-2.5">
                    <a
                      href={`tel:${ch.number.replace(/\s+/g, '')}`}
                      className="font-mono text-sm font-extrabold text-ink transition hover:text-brand"
                    >
                      {ch.number}
                    </a>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => copyPhone(ch.id, ch.number)}
                        className={cn(
                          'rounded-xl px-2.5 py-1 text-xs font-extrabold transition',
                          copied
                            ? 'bg-good text-white'
                            : 'bg-soft text-brand hover:brightness-95',
                        )}
                      >
                        {copied ? (
                          <span className="inline-flex items-center gap-1">
                            Copié <Check size={12} />
                          </span>
                        ) : (
                          'Copier'
                        )}
                      </button>
                      <a
                        href={`tel:${ch.number.replace(/\s+/g, '')}`}
                        className="btn btn-primary !px-3 !py-1 text-xs"
                      >
                        Appeler
                      </a>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line/70 bg-bg px-3.5 py-2.5">
                    <a
                      href={`tel:${ch.number.replace(/\s+/g, '')}`}
                      className="font-mono text-sm font-extrabold text-ink transition hover:text-brand"
                    >
                      {ch.mail}
                    </a>
                    <div className="flex items-center gap-2">
                     {ch.mail && (
  <a
    href={`mailto:${ch.mail.replace(/\s+/g, '')}`}
    className="btn btn-primary !px-3 !py-1 text-xs"
  >
    Contacter par mail
  </a>
)}

                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ==================== RETOUR LANDING / CONNEXION ==================== */}
        <section className="card flex flex-col items-center justify-between gap-4 border-2 border-brand/20 bg-soft/40 p-5 text-center sm:flex-row sm:text-left">
          <div className="min-w-0">
            <h2 className="h-display text-xl text-ink">Prêt à reprendre tes révisions ?</h2>
            <p className="mt-0.5 text-xs font-bold text-muted sm:text-sm">
              Rejoins ta classe sur Akademia ou retourne explorer la présentation de la plateforme.
            </p>
          </div>
          <div className="flex w-full shrink-0 flex-col gap-2.5 sm:w-auto sm:flex-row">
            <Link to="/bienvenue" className="btn btn-soft">
              <ArrowLeft size={16} /> Retour à l’accueil
            </Link>
            <Link to={user ? '/' : '/connexion?mode=up'} className="btn btn-primary">
              {user ? 'Ouvrir mon espace' : 'Créer un compte'} <ArrowRight size={16} />
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
