import type { ChapterMeta, StudySprint } from './types';

export function localDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addLocalDays(dateKey: string, days: number): string {
  const date = new Date(`${dateKey}T12:00:00`);
  date.setDate(date.getDate() + days);
  return localDateKey(date);
}

export function makeSprintPlan(
  chapters: ChapterMeta[],
  alreadyRead: string[],
  startDate: string,
  endDate: string,
): Record<string, string[]> {
  const remaining = chapters.filter((chapter) => !alreadyRead.includes(chapter.id));
  const dateCount = Math.floor(
    (Date.parse(`${endDate}T00:00:00Z`) - Date.parse(`${startDate}T00:00:00Z`)) / 86_400_000,
  ) + 1;
  const plan: Record<string, string[]> = {};
  let offset = 0;

  for (let day = 0; day < dateCount && offset < remaining.length; day += 1) {
    const count = Math.ceil((remaining.length - offset) / (dateCount - day));
    const date = new Date(`${startDate}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + day);
    plan[date.toISOString().slice(0, 10)] = remaining.slice(offset, offset + count).map((chapter) => chapter.id);
    offset += count;
  }
  return plan;
}

export function activeSprint(sprints: Record<string, StudySprint>): StudySprint | undefined {
  return Object.values(sprints).find((sprint) => sprint.status === 'active');
}

export function formatSprintDate(dateKey: string): string {
  const date = new Date(`${dateKey}T12:00:00`);
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' }).format(date);
}
