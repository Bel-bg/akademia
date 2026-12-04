import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Cross as Close, Sparkles } from '@getpapillon/papicons';
import { getModule } from '@/lib/content';
import { moduleRatio } from '@/lib/stats';
import { activeSprint, localDateKey } from '@/lib/studySprints';
import { useAuth } from '@/state/AuthContext';
import { useStore } from '@/state/Store';

export default function StudySprintBanner() {
  const { user } = useAuth();
  const { state } = useStore();
  const { pathname } = useLocation();
  const sprint = activeSprint(state.studySprints ?? {});
  const module = getModule(sprint?.moduleId);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!sprint || !module || pathname.startsWith('/sprints')) {
      setVisible(false);
      return;
    }
    const key = `akademia:sprint-banner:${user?.id ?? 'guest'}:${sprint.moduleId}`;
    try {
      if (localStorage.getItem(key) === localDateKey()) {
        setVisible(false);
        return;
      }
      localStorage.setItem(key, localDateKey());
    } catch {
      // The banner remains available when browser storage is blocked.
    }
    setVisible(true);
  }, [module, pathname, sprint, user?.id]);

  if (!visible || !sprint || !module) return null;
  const percent = Math.round(moduleRatio(state, module) * 100);
  const chaptersToday = Object.entries(sprint.plan)
    .filter(([date]) => date <= localDateKey())
    .flatMap(([, ids]) => ids)
    .filter((id) => !(state.chaptersRead[module.id] ?? []).includes(id)).length;

  return (
    <aside role="status" className="card mb-4 flex items-center gap-3 border-brand/25 bg-soft/50 p-3 sm:p-4">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand text-white">
        <Sparkles size={20} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-display text-sm font-extrabold text-ink">Ton sprint t’attend · {module.title}</p>
        <p className="text-xs font-semibold text-muted">
          {percent}% du cours · {chaptersToday ? `${chaptersToday} chapitre(s) prévus aujourd’hui` : 'Garde le cap jusqu’à ta date d’examen'}
        </p>
      </div>
      <Link to={`/sprints?module=${module.id}`} className="btn btn-primary !px-3 !py-2 text-xs">
        Voir <ArrowRight size={14} />
      </Link>
      <button
        type="button"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-muted hover:bg-card hover:text-ink"
        onClick={() => setVisible(false)}
        aria-label="Masquer le rappel du sprint aujourd’hui"
      >
        <Close size={17} />
      </button>
    </aside>
  );
}
