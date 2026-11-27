import type { SessionFeedback } from "../types/models";
import { isNewWeight } from "../types/models";
import { addDays } from "./performance";

// Umbral del panel "Requiere atención"
export const HEAVY_MIN = 2;

export interface AttentionWindow {
  today: string;
  nextWeekStart: string; // lunes de la semana que viene
  nextWeekEnd: string; // domingo de la semana que viene
}

export function attentionWindow(today: string): AttentionWindow {
  const [y, m, d] = today.split("-").map(Number);
  const day = new Date(y, m - 1, d).getDay(); // 0 domingo ... 6 sábado
  const daysToNextMonday = day === 0 ? 1 : 8 - day;
  const nextWeekStart = addDays(today, daysToNextMonday);
  return {
    today,
    nextWeekStart,
    nextWeekEnd: addDays(nextWeekStart, 6),
  };
}

export interface AthleteAttention {
  unseenFeedback: number;
  newWeights: number; // ejercicios con peso distinto al planificado (en feedback sin ver)
  heavy: number; // ejercicios marcados "Pesado" (en feedback sin ver)
  nextWeekEmpty: boolean; // no tiene sesiones la semana que viene
}

export function athleteAttention(
  plannedDates: Iterable<string>,
  unseenFeedback: SessionFeedback[],
  w: AttentionWindow,
): AthleteAttention {
  const planned = [...plannedDates];
  const exercises = unseenFeedback.flatMap((f) => f.exercises ?? []);
  return {
    unseenFeedback: unseenFeedback.length,
    newWeights: exercises.filter(isNewWeight).length,
    heavy: exercises.filter((e) => e.feel === "Pesado").length,
    nextWeekEmpty: !planned.some((date) => date >= w.nextWeekStart && date <= w.nextWeekEnd),
  };
}

export function needsAttention(a: AthleteAttention): boolean {
  return a.unseenFeedback > 0 || a.nextWeekEmpty || a.newWeights > 0 || a.heavy >= HEAVY_MIN;
}
