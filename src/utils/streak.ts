// Racha del atleta: sesiones planificadas cumplidas seguidas.
// - Los días sin sesión (descanso) no suman ni cortan.
// - La sesión de HOY sin completar todavía no corta (está pendiente).
// - Una sesión pasada sin completar corta la racha.
// Las fechas son ISO "yyyy-MM-dd": compararlas como texto respeta el orden.

export type TodayStatus = "done" | "pending" | "rest";

export interface StreakResult {
  current: number;
  best: number;
  todayStatus: TodayStatus;
  weekPlanned: number;
  weekDone: number;
  lastCompletedDate: string | null;
}

export function computeStreak(
  plannedDates: Iterable<string>,
  completedDates: ReadonlySet<string>,
  today: string,
  weekStart: string,
  weekEnd: string,
): StreakResult {
  const planned = Array.from(new Set(plannedDates)).sort();
  const pastAndToday = planned.filter((d) => d <= today);

  // Racha actual: de la sesión más reciente hacia atrás
  let current = 0;
  for (let i = pastAndToday.length - 1; i >= 0; i--) {
    const date = pastAndToday[i];
    if (completedDates.has(date)) current++;
    else if (date === today) continue; // pendiente: no suma ni corta
    else break;
  }

  // Mejor racha: la serie más larga de todo el historial
  let best = 0;
  let run = 0;
  for (const date of pastAndToday) {
    if (completedDates.has(date)) {
      run++;
      best = Math.max(best, run);
    } else if (date !== today) {
      run = 0;
    }
  }
  best = Math.max(best, current);

  const todayPlanned = planned.includes(today);
  const todayStatus: TodayStatus = !todayPlanned ? "rest" : completedDates.has(today) ? "done" : "pending";

  const week = planned.filter((d) => d >= weekStart && d <= weekEnd);
  const weekDone = week.filter((d) => completedDates.has(d)).length;

  const completedPlanned = pastAndToday.filter((d) => completedDates.has(d));
  const lastCompletedDate = completedPlanned.length ? completedPlanned[completedPlanned.length - 1] : null;

  return { current, best, todayStatus, weekPlanned: week.length, weekDone, lastCompletedDate };
}

// Fecha local en ISO "yyyy-MM-dd" (sin pasar por UTC)
export function toLocalIso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// Lunes y domingo de la semana de `d`
export function weekBounds(d: Date): { weekStart: string; weekEnd: string } {
  const start = new Date(d);
  const day = start.getDay();
  start.setDate(start.getDate() - (day === 0 ? 6 : day - 1));
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  return { weekStart: toLocalIso(start), weekEnd: toLocalIso(end) };
}
