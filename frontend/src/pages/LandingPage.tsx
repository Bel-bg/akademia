import { ReactNode, useEffect, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '@/state/AuthContext';
import { TextBubble } from '@getpapillon/papicons';
import { PROGRAMMES } from '@/lib/cursus';
import { Mascot } from '@/components/Mascot';
import { GlassesCloud } from '@/components/GlassesCloud';
import { HoodedFigure } from '@/components/quest/HoodedFigure';
import ModeToggle from '@/components/ModeToggle';
import { CrossedSwordsIcon, FourPointStar, WinnerTrophyCup } from '@/components/Decor';
import { THEMES, type ThemeId } from '@/state/Theme';
import { cn } from '@/lib/utils';

/** Apparition douce au défilement (désactivée si l'utilisateur réduit les animations). */
function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={cn('transition duration-700 ease-out', shown ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0', className)}
    >
      {children}
    </div>
  );
}

const STEPS = [
  { n: '1', title: 'Crée ton compte', text: 'Choisis ta filière et ton année. Ton espace, tes cours et ton classement sont prêts.' },
  { n: '2', title: 'Apprends et t’entraîne', text: 'Cours illustrés, QCM, défis éclair, cartes mémoire et épreuves blanches.' },
  { n: '3', title: 'Progresse et gagne', text: 'XP, flamme quotidienne, badges et classement de ta classe.' },
];

const ADVANTAGES = [
  ['Une plateforme par classe', 'Chaque filière et chaque année a son espace : tu ne vois que ce qui te concerne, et tu peux visiter les autres classes.'],
  ['Une révision qui s’adapte', 'Les questions ratées reviennent demain, celles que tu maîtrises s’espacent. Tu révises ce qu’il faut, quand il faut.'],
  ['Motivant, sans pression', 'XP, flamme, 25 badges et niveaux transforment la révision en habitude.'],
  ['Pensé pour l’ENEAM', 'Le contenu suit les matières de ton cursus, avec des épreuves blanches pour te préparer aux examens.'],
  ['Mode clair et sombre', 'Un thème de couleur par filière, et un mode sombre pour réviser le soir.'],
  ['Gratuit pour commencer', 'Crée ton compte en une minute et commence directement.'],
];

function SectionTitle({ kicker, title, sub }: { kicker: string; title: string; sub?: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <span className="inline-flex rounded-full bg-soft px-3.5 py-1 text-xs font-black uppercase tracking-wider text-brand">{kicker}</span>
      <h2 className="h-display mt-3 text-3xl sm:text-4xl">{title}</h2>
      {sub && <p className="mt-2 text-sm font-semibold text-muted sm:text-base">{sub}</p>}
    </div>
  );
}

/** Maquette de QCM, dessinée en CSS : montre l'écran sans image à télécharger. */
function QuizMock() {
  return (
    <div className="card w-full max-w-sm space-y-3 p-5" aria-hidden="true">
      <div className="flex items-center justify-between text-xs font-black text-muted">
        <span>Question 4 / 10</span>
        <span className="rounded-full bg-soft px-2.5 py-0.5 text-brand">+10 XP</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-soft"><div className="h-full w-[40%] rounded-full bg-brand" /></div>
      <p className="font-display text-base font-black text-ink">Quel protocole attribue automatiquement une adresse IP ?</p>
      {['DNS', 'DHCP', 'SMTP'].map((o, i) => (
        <div
          key={o}
          className={cn(
            'rounded-2xl border-2 px-4 py-2.5 text-sm font-bold',
            i === 1 ? 'border-good bg-good/10 text-ink' : 'border-line bg-card text-muted',
          )}
        >
          {o} {i === 1 && <span className="float-right text-good">✓</span>}
        </div>
      ))}
    </div>
  );
}

function RankMock() {
  const rows = [['Awa', 1820], ['Koffi', 1610], ['Toi', 1495], ['Sènami', 1320]];
  return (
    <div className="card w-full max-w-sm p-5" aria-hidden="true">
      <div className="mb-3 flex items-center gap-2 font-display text-base font-black text-ink">
        <WinnerTrophyCup size={26} /> Classement de ta classe
      </div>
      <div className="space-y-2">
        {rows.map(([n, xp], i) => (
          <div key={n} className={cn('flex items-center gap-3 rounded-2xl px-3 py-2 text-sm font-bold', n === 'Toi' ? 'bg-soft text-brand' : 'bg-bg text-ink')}>
            <span className="w-5 text-center font-black">{i + 1}</span>
            <span className="flex-1">{n}</span>
            <span className="text-xs text-muted">{xp} XP</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function LandingPage() {
  const { user } = useAuth();
  const [previewTheme, setPreviewTheme] = useState<ThemeId>(() => {
    try {
      const saved = localStorage.getItem('akademia:theme') as ThemeId | null;
      return THEMES.some((t) => t.id === saved) && saved ? saved : 'ciel';
    } catch {
      return 'ciel';
    }
  });
  if (user) return <Navigate to="/" replace />;

  const applyPreviewTheme = (next: ThemeId) => {
    setPreviewTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem('akademia:theme', next);
    } catch {
      /* ignore */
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
            <a href="/cours/" className="btn btn-soft max-md:!hidden">Cours</a>
            <Link to="/contact" className="btn btn-soft max-md:!hidden">Contact</Link>
            <Link to="/connexion?mode=in" className="btn btn-soft max-sm:!hidden">Se connecter</Link>
            <Link to="/connexion?mode=up" className="btn btn-primary whitespace-nowrap">S’inscrire</Link>
          </div>
        </div>
      </header>

      {/* Héros */}
      <section className="relative">
        <div className="pointer-events-none absolute inset-0 -z-0 bg-gradient-to-b from-[rgb(var(--bg-tinted))] to-transparent" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-12 lg:grid-cols-2 lg:pt-20">
          <div className="text-center lg:text-left">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-soft px-3.5 py-1 text-xs font-black uppercase tracking-wider text-brand">
              La plateforme des étudiants de l’ENEAM
            </span>
            <h1 className="h-display mt-4 text-4xl leading-[1.05] sm:text-5xl lg:text-6xl">
              Révise mieux. <span className="text-brand">Joue le jeu.</span> Réussis.
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-base font-semibold text-muted sm:text-lg lg:mx-0">
              Cours, QCM, cartes mémoire et épreuves blanches, avec XP, badges et classement de ta classe pour garder le rythme jusqu’aux examens.
            </p>
            <div className="mt-7 flex flex-col items-center gap-3 sm:flex-row lg:justify-start sm:justify-center">
              <Link to="/connexion?mode=up" className="btn btn-primary btn-lg w-full sm:w-auto">Commencer gratuitement</Link>
              <a href="#fonctionnement" className="btn btn-soft btn-lg w-full sm:w-auto">Voir comment ça marche</a>
            </div>
            <p className="mt-3 text-xs font-bold text-muted">Sans carte bancaire · Inscription en 1 minute</p>
          </div>

          <div className="relative mx-auto flex w-full max-w-md justify-center">
            <div className="absolute -inset-6 rounded-[3rem] bg-brand/10 blur-2xl" />
            <div className="relative">
              <Mascot mood="excited" size={230} graduationCap />
            </div>
          </div>
        </div>
      </section>

      {/* Chiffres vérifiables */}
      <section className="border-y border-line/70 bg-card">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-4 px-4 py-6 text-center sm:grid-cols-4">
          {[
            [String(PROGRAMMES.length), 'filières de l’ENEAM'],
            ['3', 'années par filière'],
            ['25', 'badges à débloquer'],
            ['5', 'façons de réviser'],
          ].map(([v, l]) => (
            <div key={l}>
              <div className="h-display text-3xl text-brand">{v}</div>
              <div className="text-xs font-bold text-muted">{l}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Fonctionnement */}
      <section id="fonctionnement" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:py-20">
        <SectionTitle kicker="Comment ça marche" title="Trois étapes, et c’est parti" />
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <Reveal key={s.n} delay={i * 100}>
              <div className="card h-full p-6">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand font-display text-xl font-black text-white shadow-btn-brand">{s.n}</span>
                <h3 className="h-display mt-4 text-xl">{s.title}</h3>
                <p className="mt-1.5 text-sm font-semibold text-muted">{s.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Aperçu : réviser */}
      <section id="reviser" className="scroll-mt-16 bg-card">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-2 sm:py-20">
          <Reveal className="flex justify-center md:order-2"><QuizMock /></Reveal>
          <Reveal className="md:order-1">
            <span className="rounded-full bg-soft px-3.5 py-1 text-xs font-black uppercase tracking-wider text-brand">Réviser</span>
            <h2 className="h-display mt-3 text-3xl sm:text-4xl">Une révision qui apprend de toi</h2>
            <p className="mt-3 text-base font-semibold text-muted">
              Tu rates une question ? Elle revient demain. Tu la maîtrises ? Elle s’espace. Akademia repère aussi les chapitres à renforcer pour que tu passes ton temps où ça compte.
            </p>
            <ul className="mt-4 space-y-2 text-sm font-bold">
              {['QCM par chapitre et défis éclair', 'Cartes mémoire et épreuves blanches', 'Rappel « À réviser aujourd’hui »'].map((t) => (
                <li key={t} className="flex items-center gap-2"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-good/15 text-xs text-good">✓</span>{t}</li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      {/* Aperçu : classement */}
      <section id="classement" className="mx-auto grid max-w-6xl scroll-mt-16 items-center gap-10 px-4 py-16 md:grid-cols-2 sm:py-20">
        <Reveal className="flex justify-center"><RankMock /></Reveal>
        <Reveal>
          <span className="rounded-full bg-soft px-3.5 py-1 text-xs font-black uppercase tracking-wider text-brand">Se mesurer</span>
          <h2 className="h-display mt-3 text-3xl sm:text-4xl">Un classement pour chaque classe</h2>
          <p className="mt-3 text-base font-semibold text-muted">
            IG1, IG2, GRH3, STAT1… Tu te compares aux étudiants de ta classe, et tu peux aller voir les autres filières et années quand tu veux.
          </p>
        </Reveal>
      </section>

      {/* Filières */}
      <section id="filieres" className="scroll-mt-16 bg-card">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:py-20">
          <SectionTitle kicker="Toutes les filières" title="Chaque filière a son espace" sub="Ton espace garde ta couleur, tes cours et ton classement." />
          <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {PROGRAMMES.map((p, i) => (
              <Reveal key={p.id} delay={(i % 4) * 80}>
                <div className="card flex h-full flex-col items-center p-4 text-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand font-display text-sm font-black tracking-wide text-white" aria-hidden="true">{p.short}</span>
                  <div className="mt-3 text-sm font-extrabold leading-snug text-ink">{p.name}</div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Battle */}
      <section id="battle" className="mx-auto max-w-4xl scroll-mt-16 px-4 py-16 text-center sm:py-20">
        <Reveal>
          <div className="mx-auto flex w-fit items-center gap-3">
            <Mascot size={86} color="#1D6FFF" animate={false} />
            <CrossedSwordsIcon size={34} className="text-brand" />
            <Mascot size={86} color="#7C3AED" animate={false} />
          </div>
          <h2 className="h-display mt-4 text-3xl sm:text-4xl">ARI contre AIP : la Battle de la semaine</h2>
          <p className="mx-auto mt-3 max-w-xl text-base font-semibold text-muted">
            En 3ᵉ année d’Informatique de Gestion, les deux spécialités s’affrontent du lundi au samedi. Chaque XP gagné fait avancer ton camp.
          </p>
        </Reveal>
      </section>

      {/* Avantages */}
      <section id="pourquoi" className="scroll-mt-16 bg-card">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:py-20">
          <SectionTitle kicker="Pourquoi Akademia" title="Tout pour tenir sur la durée" />
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ADVANTAGES.map(([t, d], i) => (
              <Reveal key={t} delay={(i % 3) * 80}>
                <div className="h-full rounded-3xl border border-line bg-bg p-5">
                  <h3 className="h-display text-lg">{t}</h3>
                  <p className="mt-1.5 text-sm font-semibold text-muted">{d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== SCÈNE COSMIQUE + ESCADRON DE PERSONNAGES (HORIZON GAME UI) ==================== */}
      <section className="relative overflow-hidden bg-[linear-gradient(180deg,#080a21_0%,#121647_55%,#232982_100%)] pt-16 text-white sm:pt-24">
        {/* Halo cosmique et étoiles scintillantes */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-64 opacity-70"
          style={{ background: 'radial-gradient(ellipse 70% 100% at 50% 100%, rgb(99 102 241 / 0.45), transparent 72%)' }}
          aria-hidden="true"
        />
        {[
          ['8%', '18%', 16, '0s'],
          ['18%', '64%', 12, '0.6s'],
          ['26%', '28%', 10, '1.2s'],
          ['74%', '22%', 14, '0.4s'],
          ['84%', '56%', 18, '0.9s'],
          ['91%', '26%', 11, '1.5s'],
        ].map(([left, top, size, delay], idx) => (
          <span
            key={idx}
            className="twinkle pointer-events-none absolute text-white/40"
            style={{ left: String(left), top: String(top), animationDelay: String(delay) }}
            aria-hidden="true"
          >
            <FourPointStar size={Number(size)} color="currentColor" />
          </span>
        ))}

        <div className="relative z-10 mx-auto max-w-4xl px-4 text-center">
          <Reveal>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1 text-xs font-black uppercase tracking-wider text-indigo-100 backdrop-blur-sm">
              Prêt à entrer dans l’arène ?
            </span>
            <h2 className="h-display mt-4 text-3xl leading-tight sm:text-5xl">
              Rejoins ta classe sur Akademia
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm font-semibold text-indigo-100/80 sm:text-base">
              Crée ton compte en une minute, débloque tes formations interactives et tes missions secrètes, et grimpe dans le classement.
            </p>
            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                to="/connexion?mode=up"
                className="btn btn-lg w-full bg-white text-[#2b328c] shadow-[0_5px_0_0_rgba(15,23,66,0.45)] hover:bg-indigo-50 sm:w-auto"
              >
                Créer mon compte gratuitement
              </Link>
              <Link
                to="/connexion?mode=in"
                className="btn btn-lg w-full border border-white/25 bg-white/10 text-white backdrop-blur-sm hover:bg-white/20 sm:w-auto"
              >
                J’ai déjà un compte
              </Link>
            </div>
          </Reveal>
        </div>

        {/* Personnages posés sur la ligne d'horizon du footer (façon Discord Game UI) */}
        <div className="relative z-10 mx-auto mt-10 flex max-w-5xl items-end justify-center gap-2 px-3 sm:mt-14 sm:gap-6">
          <div className="hidden translate-y-2 sm:block">
            <Mascot mood="wink" size={92} color="#FF574A" animate={false} />
          </div>
          <div className="translate-y-2 sm:translate-y-1">
            <GlassesCloud size={118} color="#18B8E8" className="h-[74px] w-[98px] sm:h-[92px] sm:w-[122px]" />
          </div>
          <div className="relative z-20 -mx-1 translate-y-2">
            <div
              className="pointer-events-none absolute -inset-3 rounded-full bg-indigo-400/25 blur-xl"
              aria-hidden="true"
            />
            <Mascot mood="excited" size={146} color="#7C3AED" graduationCap className="relative h-[112px] w-[112px] sm:h-[146px] sm:w-[146px]" />
          </div>
          <div className="translate-y-3 sm:translate-y-2">
            <HoodedFigure size={84} tilt className="scale-90 sm:scale-100" />
          </div>
          <div className="hidden translate-y-2 md:block">
            <Mascot mood="proud" size={94} color="#10B981" animate={false} />
          </div>
        </div>
      </section>

      {/* ==================== FOOTER GAME UI STYLE DISCORD ==================== */}
      <footer
        className="relative overflow-hidden text-white"
        style={{ background: 'linear-gradient(180deg, #3740ba 0%, #4853dd 46%, #5865f2 100%)' }}
      >
        {/* Lueur subtile en haut de l'horizon */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/35 to-transparent"
          aria-hidden="true"
        />

        <div className="relative z-10 mx-auto max-w-6xl px-5 pt-12 sm:px-8 sm:pt-16">
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
            {/* Colonne gauche : Emblème + Sélecteur Thème/Filière (style pill Discord) + Réseaux */}
            <div className="space-y-6 lg:col-span-4">
              <Link to="/bienvenue" className="inline-flex items-center gap-2.5 group">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-[#434cd9] shadow-[0_4px_0_0_rgba(15,23,66,0.3)] transition-transform group-hover:scale-105">
                  <Mascot size={32} color="#434cd9" animate={false} />
                </span>
                <span className="h-display text-2xl tracking-tight text-white">Akademia</span>
              </Link>

              <div>
                <label htmlFor="landing-theme-select" className="mb-2 block text-xs font-extrabold uppercase tracking-wider text-white/65">
                  Ambiance de filière
                </label>
                <div className="relative inline-block w-full max-w-[240px]">
                  <select
                    id="landing-theme-select"
                    value={previewTheme}
                    onChange={(e) => applyPreviewTheme(e.target.value as ThemeId)}
                    className="w-full cursor-pointer appearance-none rounded-xl border border-white/20 bg-white/15 px-4 py-2.5 pr-10 text-sm font-extrabold text-white shadow-sm backdrop-blur-sm transition hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-white/50"
                  >
                    {THEMES.map((t) => (
                      <option key={t.id} value={t.id} className="bg-[#232982] text-white">
                        {t.name}
                      </option>
                    ))}
                  </select>
                  <svg
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    aria-hidden="true"
                    className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/85"
                  >
                    <path
                      fillRule="evenodd"
                      d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.168l3.71-3.938a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06z"
                      clipRule="evenodd"
                    />
                  </svg>
                </div>
              </div>

              <div>
                <p className="mb-2.5 text-xs font-extrabold uppercase tracking-wider text-white/65">
                  Campus &amp; Communauté
                </p>
                <div className="flex items-center gap-3">
                  {[
                    {
                      label: 'Battle ARI vs AIP',
                      href: '#battle',
                      icon: (
                        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2" />
                        </svg>
                      ),
                    },
                    {
                      label: 'Toutes les filières',
                      href: '#filieres',
                      icon: (
                        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                          <path d="M6 12v5c3 3 9 3 12 0v-5" />
                        </svg>
                      ),
                    },
                    {
                      label: 'Classement',
                      href: '#classement',
                      icon: (
                        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22M18 2H6v7a6 6 0 0 0 12 0V2Z" />
                        </svg>
                      ),
                    },
                    {
                      label: 'Révision intelligente',
                      href: '#reviser',
                      icon: (
                        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
                        </svg>
                      ),
                    },
                  ].map((s) => (
                    <a
                      key={s.label}
                      href={s.href}
                      aria-label={s.label}
                      title={s.label}
                      className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white transition hover:-translate-y-0.5 hover:bg-white/20"
                    >
                      {s.icon}
                    </a>
                  ))}
                </div>
              </div>
            </div>

            {/* Colonne droite : 4 colonnes de liens structurés façon Discord */}
            <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:col-span-8">
              <div>
                <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-white/60">Plateforme</h3>
                <ul className="space-y-2.5 text-sm font-bold">
                  <li><a href="#reviser" className="text-white/95 transition hover:underline">Cours &amp; Modules</a></li>
                  <li><Link to="/connexion?mode=up" className="text-white/95 transition hover:underline">Formations coachées</Link></li>
                  <li><Link to="/connexion?mode=up" className="text-white/95 transition hover:underline">Missions secrètes</Link></li>
                  <li><a href="#reviser" className="text-white/95 transition hover:underline">QCM &amp; Défi éclair</a></li>
                  <li><a href="#reviser" className="text-white/95 transition hover:underline">Épreuves blanches</a></li>
                </ul>
              </div>

              <div>
                <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-white/60">Filières</h3>
                <ul className="space-y-2.5 text-sm font-bold">
                  <li><a href="#filieres" className="text-white/95 transition hover:underline">IG1 · IG2 · IG3</a></li>
                  <li><a href="#battle" className="text-white/95 transition hover:underline">Battle ARI vs AIP</a></li>
                  <li><a href="#filieres" className="text-white/95 transition hover:underline">GRH &amp; Management</a></li>
                  <li><a href="#filieres" className="text-white/95 transition hover:underline">Statistique &amp; Finance</a></li>
                </ul>
              </div>

              <div>
                <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-white/60">Méthode</h3>
                <ul className="space-y-2.5 text-sm font-bold">
                  <li><a href="#fonctionnement" className="text-white/95 transition hover:underline">Comment ça marche</a></li>
                  <li><a href="#reviser" className="text-white/95 transition hover:underline">Répétition espacée</a></li>
                  <li><a href="#classement" className="text-white/95 transition hover:underline">Classement &amp; Badges</a></li>
                  <li><a href="#pourquoi" className="text-white/95 transition hover:underline">Mode clair &amp; sombre</a></li>
                  <li><a href="#pourquoi" className="text-white/95 transition hover:underline">Pourquoi Akademia</a></li>
                </ul>
              </div>

              <div>
                <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-white/60">Accès</h3>
                <ul className="space-y-2.5 text-sm font-bold">
                  <li><Link to="/connexion?mode=up" className="text-white/95 transition hover:underline">Créer un compte</Link></li>
                  <li><Link to="/connexion?mode=in" className="text-white/95 transition hover:underline">Se connecter</Link></li>
                  <li><Link to="/contact" className="text-white/95 transition hover:underline">Contacter l’équipe</Link></li>
                  <li><a href="#filieres" className="text-white/95 transition hover:underline">Programme ENEAM</a></li>
                  <li><a href="#battle" className="text-white/95 transition hover:underline">Règles de Battle</a></li>
                </ul>
              </div>
            </div>
          </div>

          {/* Barre de séparation + signature */}
          <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/15 py-5 text-xs font-bold text-white/75 sm:flex-row">
            <span>© {new Date().getFullYear()} Akademia · Fait pour les étudiants de l’ENEAM</span>
          </div>
        </div>

        {/* Mot-symbole géant façon poster Discord tout en bas */}
        <div className="pointer-events-none select-none overflow-hidden px-2 pt-2 -mb-[0.12em]" aria-hidden="true">
          <div className="bg-gradient-to-b from-white via-white to-white/70 bg-clip-text text-center font-display text-[19.5vw] font-black leading-[0.78] tracking-[-0.04em] text-transparent sm:text-[17vw] lg:text-[13.8rem] xl:text-[15.5rem]">
            Akademia
          </div>
        </div>
      </footer>

      {/* Bouton de contact permanent (flottant Game UI) */}
      <Link
        to="/contact"
        aria-label="Contacter l’équipe et découvrir l’histoire d’Akademia"
        className="fixed bottom-4 right-4 z-50 inline-flex items-center gap-2.5 rounded-full border-2 border-white/25 bg-brand px-4 py-3 font-display text-sm font-extrabold text-white shadow-[0_6px_0_0_rgb(var(--brand-press)),0_12px_28px_rgba(15,23,66,0.3)] transition hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0.5 sm:bottom-6 sm:right-6 sm:px-5"
      >
        <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-white/20">
          <TextBubble size={15} />
          <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-brand bg-good" />
        </span>
        <span className="hidden sm:inline">Contacter l’équipe</span>
        <span className="sm:hidden">Contact</span>
      </Link>
    </div>
  );
}