import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Check, Clock, Folder, Sparkles } from '@getpapillon/papicons';
import PushToggle from '@/components/PushToggle';
import { Bar, PageTitle } from '@/components/ui';
import { classLabel } from '@/lib/cursus';
import { modules } from '@/lib/content';
import { moduleRatio, readCount } from '@/lib/stats';
import { activeSprint, addLocalDays, formatSprintDate, localDateKey } from '@/lib/studySprints';
import type { ModuleMeta } from '@/lib/types';
import { useIdentity, useMyModules } from '@/state/useAnnee';
import { useStore } from '@/state/Store';

function moduleFor(id: string | undefined): ModuleMeta | undefined {
  return id ? modules.find((module) => module.id === id) : undefined;
}

export default function StudySprintPage() {
  const { state, startStudySprint, completeStudySprint, restoreModule } = useStore();
  const identity = useIdentity();
  const className = classLabel(identity.programme, identity.annee, identity.filiere);
  const myModules = useMyModules();
  const [params] = useSearchParams();
  const active = activeSprint(state.studySprints);
  const activeModule = moduleFor(active?.moduleId);
  const availableModules = myModules.filter((module) => !state.archivedModules[module.id]);
  const today = localDateKey();
  const [selectedModule, setSelectedModule] = useState(active?.moduleId ?? availableModules[0]?.id ?? '');
  const [endDate, setEndDate] = useState(() => active?.endDate ?? addLocalDays(today, 6));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const timeZone = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', []);
  const archived = myModules.filter((module) => state.archivedModules[module.id]);

  useEffect(() => {
    const requested = params.get('module');
    if (
      requested
      && (!active || active.moduleId === requested)
      && availableModules.some((module) => module.id === requested)
    ) setSelectedModule(requested);
  }, [active, params, availableModules]);

  useEffect(() => {
    if (!selectedModule || !availableModules.some((module) => module.id === selectedModule)) {
      setSelectedModule(active?.moduleId ?? availableModules[0]?.id ?? '');
    }
  }, [active?.moduleId, availableModules, selectedModule]);

  const selected = moduleFor(selectedModule);
  const activeRead = activeModule ? readCount(state, activeModule) : 0;
  const activeRatio = activeModule ? moduleRatio(state, activeModule) : 0;
  const activeReadIds = new Set(state.chaptersRead[active?.moduleId ?? ''] ?? []);
  const queuedChapterIds = active
    ? Object.entries(active.plan)
      .filter(([date]) => date <= today)
      .flatMap(([, ids]) => ids)
      .filter((id) => !activeReadIds.has(id))
    : [];
  const queuedChapters = activeModule
    ? queuedChapterIds.map((id) => activeModule.chapters.find((chapter) => chapter.id === id)).filter((chapter) => chapter !== undefined)
    : [];
  const remainingCount = activeModule
    ? activeModule.chapters.length - activeRead
    : 0;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selected) return;
    if (active && active.moduleId !== selected.id && !window.confirm('Le sprint actuel sera arrêté sans masquer sa matière. Continuer avec cette nouvelle matière ?')) return;
    setSaving(true);
    setError('');
    try {
      await startStudySprint(selected.id, today, endDate, timeZone);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Impossible de créer le sprint.');
    } finally {
      setSaving(false);
    }
  };

  const complete = async () => {
    if (!active) return;
    setSaving(true);
    setError('');
    try {
      await completeStudySprint(active.moduleId);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Impossible de terminer le sprint.');
    } finally {
      setSaving(false);
    }
  };

  const restore = async (moduleId: string) => {
    setSaving(true);
    setError('');
    try {
      await restoreModule(moduleId);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Impossible de restaurer le module.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageTitle
        title="Sprint de révision"
        sub="Choisis une matière et une date d’échéance : Akademia répartit les chapitres à revoir et te rappelle tes séances."
        icon={<Sparkles size={30} />}
      />

      {active && activeModule && (
        <section className="card space-y-4 p-5 sm:p-6" aria-labelledby="active-sprint-title">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-extrabold uppercase tracking-wide text-brand">Sprint en cours</p>
              <h2 id="active-sprint-title" className="h-display mt-1 text-xl sm:text-2xl">{activeModule.title}</h2>
              <p className="mt-1 text-sm font-semibold text-muted">
                À terminer avant le {formatSprintDate(active.endDate)} · adapté au cursus {className}
              </p>
            </div>
            <Link to={`/m/${activeModule.id}`} className="btn btn-soft !py-2 text-xs">
              Ouvrir la matière <ArrowRight size={15} />
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <Bar value={activeRatio} color={activeModule.color} h={12} />
            <span className="shrink-0 font-display text-sm font-extrabold">{Math.round(activeRatio * 100)}%</span>
          </div>
          <p className="text-xs font-bold text-muted">{activeRead}/{activeModule.chapters.length} chapitres consultés · {remainingCount} à revoir</p>

          <div className="rounded-2xl bg-soft/70 p-4">
            <h3 className="font-display text-sm font-extrabold text-ink">
              {queuedChapters.length ? 'À revoir aujourd’hui' : 'Séance du jour'}
            </h3>
            {queuedChapters.length ? (
              <ul className="mt-2 space-y-2">
                {queuedChapters.map((chapter) => (
                  <li key={chapter.id}>
                    <Link
                      to={`/m/${activeModule.id}/lire/${chapter.id}`}
                      className="flex min-h-11 items-center justify-between gap-3 rounded-xl bg-card px-3 py-2 text-sm font-bold text-brand hover:bg-card/80"
                    >
                      <span className="min-w-0">{chapter.number} · {chapter.title}</span>
                      <ArrowRight size={15} className="shrink-0" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-sm font-semibold text-muted">
                {remainingCount ? 'Aucun chapitre en retard pour aujourd’hui. Ta prochaine séance arrive bientôt.' : 'Tous les chapitres sont consultés. Tu peux déclarer ta révision terminée.'}
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-line/70 px-4 py-3">
            <div className="flex items-center gap-2 font-display text-sm font-extrabold"><Clock size={17} className="text-brand" /> Rappels du sprint</div>
            <p className="mt-1 text-xs font-semibold text-muted">Chaque jour à 08 h, 17 h et 21 h ({timeZone}). Active les notifications sur cet appareil pour les recevoir même quand Akademia est fermé.</p>
            <PushToggle />
          </div>

          {error && <p role="alert" className="text-sm font-bold text-bad">{error}</p>}
          <button type="button" className="btn btn-primary w-full sm:w-auto" disabled={saving} onClick={() => void complete()}>
            <Check size={17} /> {saving ? 'Enregistrement…' : 'Déjà révisé · masquer cette matière'}
          </button>
          <p className="text-xs font-semibold text-muted">Tu pourras retrouver cette matière et la restaurer plus bas, ou la reprendre plus tard depuis sa page.</p>
        </section>
      )}

      <section className="card space-y-4 p-5 sm:p-6" aria-labelledby="create-sprint-title">
        <div>
          <h2 id="create-sprint-title" className="h-display text-lg">Préparer un sprint</h2>
          <p className="mt-1 text-sm font-semibold text-muted">Les chapitres non consultés sont répartis sur les jours disponibles. Un seul sprint est actif à la fois ; tu peux le replanifier ou le remplacer par une autre matière.</p>
        </div>
        {!availableModules.length ? (
          <p className="rounded-2xl bg-soft p-4 text-sm font-semibold text-muted">
            Toutes tes matières sont masquées. Restaure-en une ci-dessous pour pouvoir la réviser à nouveau.
          </p>
        ) : (
          <form onSubmit={(event) => void submit(event)} className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1.5 text-sm font-extrabold">
              <span>Matière du cursus {className}</span>
              <select
                className="input w-full"
                value={selectedModule}
                onChange={(event) => setSelectedModule(event.target.value)}
                required
              >
                {availableModules.map((module) => (
                  <option key={module.id} value={module.id}>
                    {module.title}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5 text-sm font-extrabold">
              <span>Date de l’examen / fin du sprint</span>
              <input
                className="input w-full"
                type="date"
                min={today}
                value={endDate}
                onChange={(event) => setEndDate(event.target.value)}
                required
              />
            </label>
            {selected && (
              <div className="rounded-2xl bg-soft/70 p-4 text-sm sm:col-span-2">
                <p className="font-display font-extrabold">{selected.title} · {Math.round(moduleRatio(state, selected) * 100)}% du cours consulté</p>
                <p className="mt-1 font-semibold text-muted">{selected.chapters.length - readCount(state, selected)} chapitre(s) restent à voir. Cette matière est bien dans le programme de ta classe.</p>
              </div>
            )}
            {error && <p role="alert" className="text-sm font-bold text-bad sm:col-span-2">{error}</p>}
            <div className="flex flex-col gap-2 sm:col-span-2 sm:flex-row sm:items-center">
              <button type="submit" className="btn btn-primary" disabled={saving || !selected}>
                <Sparkles size={17} /> {saving ? 'Planification…' : active ? active.moduleId === selected?.id ? 'Replanifier mon sprint' : 'Remplacer mon sprint' : 'Créer mon sprint'}
              </button>
              <span className="text-xs font-semibold text-muted">Rappels à 08 h · 17 h · 21 h, dans ton fuseau local.</span>
            </div>
          </form>
        )}
      </section>

      {archived.length > 0 && (
        <section className="card space-y-3 p-5 sm:p-6" aria-labelledby="archived-modules-title">
          <h2 id="archived-modules-title" className="h-display flex items-center gap-2 text-lg"><Folder size={19} /> Matières masquées</h2>
          <p className="text-sm font-semibold text-muted">Ces matières ont été masquées après que tu as déclaré ta révision terminée. Les restaurer les remet dans ta liste principale.</p>
          <ul className="divide-y divide-line/70">
            {archived.map((module) => (
              <li key={module.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="font-display text-sm font-extrabold">{module.title}</p>
                  <p className="text-xs font-semibold text-muted">{Math.round(moduleRatio(state, module) * 100)}% du cours consulté</p>
                </div>
                <button type="button" className="btn btn-soft !py-2 text-xs" disabled={saving} onClick={() => void restore(module.id)}>
                  Restaurer
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
