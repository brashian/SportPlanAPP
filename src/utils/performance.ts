import type { SessionFeedback } from "../types/models";

// Período del análisis: últimas N semanas hasta hoy, o todo el historial (weeks = null)
export interface Period {
  start: string | null; // null = desde el principio
  end: string;
  prevStart: string | null; // período anterior del mismo largo (null si es "todo")
  prevEnd: string | null;
}

// "2026-03-10" - 3 días → "2026-03-07" (en hora local, sin pasar por UTC)
export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function periodFor(today: string, weeks: number | null): Period {
  if (weeks === null) return { start: null, end: today, prevStart: null, prevEnd: null };
  const days = weeks * 7;
  const start = addDays(today, -(days - 1));
  return { start, end: today, prevStart: addDays(start, -days), prevEnd: addDays(start, -1) };
}

const inRange = (date: string, start: string | null, end: string) => (start === null || date >= start) && date <= end;

export interface Adherence {
  planned: number;
  done: number;
  pct: number | null; // null si no hubo sesiones planificadas
}

export function adherence(plannedDates: Iterable<string>, completedDates: ReadonlySet<string>, start: string | null, end: string): Adherence {
  const planned = [...new Set(plannedDates)].filter((d) => inRange(d, start, end));
  const done = planned.filter((d) => completedDates.has(d)).length;
  return { planned: planned.length, done, pct: planned.length ? Math.round((done / planned.length) * 100) : null };
}

export interface Effort {
  rpe: number | null; // promedio
  fatigue: number | null; // promedio (1 fresco ... 5 agotado)
  count: number; // sesiones con feedback en el período
}

const avg = (values: number[]) => (values.length ? Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10 : null);

export function effort(feedback: SessionFeedback[], start: string | null, end: string): Effort {
  const inPeriod = feedback.filter((f) => inRange(f.date, start, end));
  return {
    rpe: avg(inPeriod.map((f) => f.rpe).filter((v): v is number => v !== null)),
    fatigue: avg(inPeriod.map((f) => f.fatigue).filter((v): v is number => v !== null)),
    count: inPeriod.length,
  };
}
