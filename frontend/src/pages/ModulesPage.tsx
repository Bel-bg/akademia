import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Folder, GraduationHat } from '@getpapillon/papicons';
import { Bar, PageTitle, Tag } from '@/components/ui';
import { classLabel } from '@/lib/cursus';
import { useIdentity, useMyModules } from '@/state/useAnnee';
import { moduleRatio, readCount } from '@/lib/stats';
import { hasUnseenUpdate, isRecentlyPublished, moduleUpdateKey } from '@/lib/novelty';
import { useStore } from '@/state/Store';
import { Mascot } from '@/components/Mascot';
import { renderWithAnimatedEmojis } from '@/components/AnimatedEmoji';

export default function ModulesPage() {
  const { state } = useStore();
  const identity = useIdentity();
  const classe = classLabel(identity.programme, identity.annee, identity.filiere);
  const allModules = useMyModules();
  const modules = allModules.filter((module) => !state.archivedModules?.[module.id]);
  const hiddenCount = allModules.length - modules.length;
  return (
    <>
      <PageTitle
        title="Modules universitaires"
        sub={`Programme de ${classe} : lis le cours, lance un QCM, un défi éclair ou une épreuve.`}
        icon={<Folder size={30} />}
      />
      <Link to="/sprints" className="card mb-5 flex items-center justify-between gap-3 border-brand/20 p-4 transition hover:border-brand/40">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-soft text-brand"><Clock size={19} /></span>
          <span className="min-w-0">
            <span className="block font-display text-sm font-extrabold">Créer un sprint de révision</span>
            <span className="block text-xs font-semibold text-muted">
              {hiddenCount ? `${hiddenCount} matière(s) masquée(s) · gérer le programme et les rappels` : 'Planifie une matière jusqu’à la date de ton examen'}
            </span>
          </span>
        </div>
        <ArrowRight size={18} className="shrink-0 text-brand" />
      </Link>
      <div className="grid gap-5 sm:grid-cols-2">
        {modules.map((m) => {
          const ratio = moduleRatio(state, m);
          const started = readCount(state, m) > 0;
          const isDone = ratio >= 1;
          const isNew = isRecentlyPublished(m.publishedAt) && !started;
          const isUpdated = hasUnseenUpdate(moduleUpdateKey(m.id), m.updatedAt);
          return (
            <Link
              key={m.id}
              to={`/m/${m.id}`}
              className="card group flex flex-col justify-between p-6 transition hover:-translate-y-1 hover:shadow-pop"
            >
              <div>
                <div className="flex items-start gap-3.5 sm:items-center sm:gap-4">
                  <div
                    className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl shadow-sm transition-transform group-hover:scale-105 sm:h-20 sm:w-20 sm:rounded-3xl"
                    style={{ background: m.color + '26' }}
                  >
                    <Mascot mood="happy" size={64} color={m.color} animate={false} className="h-14 w-14 sm:h-16 sm:w-16" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <div className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-soft px-3 py-0.5 text-xs font-extrabold text-brand">
                        <GraduationHat size={14} /> {m.level}
                      </div>
                      {isDone && <Tag tone="done">Terminé</Tag>}
                      {isUpdated && <Tag tone="update">Mis à jour</Tag>}
                      {isNew && <Tag tone="new">Nouveau</Tag>}
                    </div>
                    <h2 className="h-display mt-1 text-xl leading-tight sm:text-2xl">{renderWithAnimatedEmojis(m.title)}</h2>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs font-bold text-muted">
                      <Clock size={13} className="shrink-0" /> ~{m.estimatedHours} h · {m.chapters.length} chapitres
                    </p>
                  </div>
                </div>
                <p className="mt-4 text-sm font-semibold text-muted">{renderWithAnimatedEmojis(m.description)}</p>
              </div>

              <div className="mt-5 space-y-3">
                <div className="flex items-center gap-3">
                  <Bar value={ratio} color={m.color} h={10} />
                  <span className="font-display text-sm font-extrabold text-ink">
                    {readCount(state, m)}/{m.chapters.length}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-line/60 pt-3 text-xs font-extrabold text-brand">
                  <span>Ouvrir le parcours</span>
                  <ArrowRight size={16} />
                </div>
              </div>
            </Link>
          );
        })}
        {modules.length === 0 && (
          <p className="card p-6 text-sm font-semibold text-muted sm:col-span-2">
            {hiddenCount
              ? `Toutes les matières de ${classe} sont masquées. Tu peux les restaurer depuis ton sprint de révision.`
              : `Les modules de ${classe} arrivent bientôt. Tu seras prévenu dès qu’ils sont publiés ; en attendant, suis le classement de ta classe ou explore les autres filières.`}
          </p>
        )}
      </div>

      <Link
        to="/explorer"
        className="card mt-8 flex items-center justify-between gap-3 p-4 transition hover:border-brand/40"
      >
        <div>
          <div className="font-display text-base font-extrabold">Explorer les autres filières et années</div>
          <div className="text-xs font-bold text-muted">Programmes, modules et classements des autres classes.</div>
        </div>
        <ArrowRight size={18} className="shrink-0 text-brand" />
      </Link>
    </>
  );
}
