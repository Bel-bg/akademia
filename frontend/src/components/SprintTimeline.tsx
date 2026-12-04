import { Check, Clock, Moon } from '@getpapillon/papicons';
import { cn } from '@/lib/utils';
import { localDateKey } from '@/lib/studySprints';

type DayState = 'done' | 'overdue' | 'today' | 'planned' | 'rest';

interface SprintDay {
  date: string;
  state: DayState;
  count: number;
}

function buildDays(
  plan: Record<string, string[]>,
  readIds: Set<string>,
  startDate: string,
  endDate: string,
  today: string,
): SprintDay[] {
  const days: SprintDay[] = [];
  const cursor = new Date(`${startDate}T12:00:00`);
  const last = new Date(`${endDate}T12:00:00`);
  // Garde-fou : un sprint mal formé ne doit pas geler l'écran sur une boucle infinie.
  for (let i = 0; cursor.getTime() <= last.getTime() && i < 120; i += 1) {
    const date = localDateKey(cursor);
    const ids = plan[date] ?? [];
    const done = ids.filter((id) => readIds.has(id)).length;
    let state: DayState = 'rest';
    if (ids.length === 0) {
      state = 'rest';
    } else if (date < today) {
      state = done === ids.length ? 'done' : 'overdue';
    } else if (date === today) {
      state = 'today';
    } else {
      state = 'planned';
    }
    days.push({ date, state, count: ids.length - done });
    cursor.setDate(cursor.getDate() + 1);
  }
  return days;
}

const STATE_STYLES: Record<DayState, string> = {
  done: 'border-good/30 bg-good/10 text-good',
  overdue: 'border-bad/35 bg-bad/10 text-bad',
  today: 'border-brand bg-brand text-white shadow-card scale-[1.06]',
  planned: 'border-line bg-soft/60 text-ink',
  rest: 'border-dashed border-line/70 bg-transparent text-muted/70',
};

const STATE_LABELS: Record<DayState, string> = {
  done: 'terminé',
  overdue: 'en retard',
  today: "aujourd'hui",
  planned: 'prévu',
  rest: 'jour sans chapitre',
};

/** Frise horizontale du plan de sprint : un jour = une pastille, colorée selon son état. */
export default function SprintTimeline({
  plan,
  readIds,
  startDate,
  endDate,
  today = localDateKey(),
}: {
  plan: Record<string, string[]>;
  readIds: Set<string>;
  startDate: string;
  endDate: string;
  today?: string;
}) {
  const days = buildDays(plan, readIds, startDate, endDate, today);
  if (!days.length) return null;

  return (
    <div className="-mx-1 overflow-x-auto px-1 pb-1">
      <ol className="flex min-w-max items-stretch gap-2">
        {days.map((day) => {
          const d = new Date(`${day.date}T12:00:00`);
          const weekday = new Intl.DateTimeFormat('fr-FR', { weekday: 'short' }).format(d).replace('.', '');
          const dayNum = d.getDate();
          return (
            <li
              key={day.date}
              className={cn(
                'flex w-12 shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl border py-2 text-center transition-transform sm:w-14',
                STATE_STYLES[day.state],
              )}
              aria-label={`${weekday} ${dayNum} : ${STATE_LABELS[day.state]}${day.state === 'planned' || day.state === 'overdue' ? `, ${day.count} chapitre(s)` : ''}`}
            >
              <span className="text-[10px] font-extrabold uppercase tracking-wide opacity-80">{weekday}</span>
              <span className="h-display text-base font-extrabold leading-none">{dayNum}</span>
              {day.state === 'done' && <Check size={13} className="mt-0.5" />}
              {day.state === 'overdue' && <span className="mt-0.5 text-[10px] font-extrabold">{day.count}</span>}
              {day.state === 'today' && <Clock size={12} className="mt-0.5" />}
              {day.state === 'planned' && <span className="mt-0.5 text-[10px] font-extrabold">{day.count}</span>}
              {day.state === 'rest' && <Moon size={11} className="mt-0.5 opacity-60" />}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
