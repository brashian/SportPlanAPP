import type { DailyBlock, Exercise, ExerciseFeel, SessionFeedback, SessionLog } from "../types/models";
import { isNewWeight } from "../types/models";
import { parseKg } from "../components/shared/exercise/exerciseSets";
import { normalizeTestName } from "./athleteTests";

// Mismo criterio que los testeos: sin mayúsculas, acentos ni espacios de más
export const exerciseKey = normalizeTestName;

export interface PlannedSet {
  reps: string;
  weight: string;
  kg: number | null;
  done: boolean;
}

// Un ejercicio en una sesión concreta
export interface ExerciseSession {
  date: string;
  blockId: string;
  sessionType: string;
  name: string;
  completed: boolean;
  // Series efectivas (o una fila con lo planificado si el ejercicio no tiene detalle por serie)
  sets: PlannedSet[];
  hasSetDetail: boolean;
  setsDone: number;
  // Mayor carga en kg de la sesión: series hechas o el peso que informó el atleta
  kg: number | null;
  kgReps: string;
  kgSource: "series" | "feedback" | null;
  weightUsed: string;
  feel: ExerciseFeel | null;
  newWeight: boolean;
  sessionNotes: string;
}

export interface ExerciseRecord {
  kg: number;
  date: string;
  reps: string;
  source: "series" | "feedback";
}

export interface ExerciseHistory {
  key: string;
  name: string; // como se llamó la última vez
  sessions: ExerciseSession[]; // de más vieja a más nueva
  planned: number;
  done: number;
  record: ExerciseRecord | null;
  last: { kg: number; date: string } | null;
  feels: Record<"Liviano" | "Justo" | "Pesado", number>;
  newWeights: number;
}

function sessionOf(block: DailyBlock, ex: Exercise, log?: SessionLog, feedback?: SessionFeedback): ExerciseSession {
  const completed = !!log?.completedExerciseIds.includes(ex.id);
  const doneSets = new Set(log?.completedSetIds ?? []);
  const detail = ex.setsDetail ?? [];
  const hasSetDetail = detail.length > 0;
  const sets: PlannedSet[] = hasSetDetail
    ? detail
      .filter((s) => s.type === "efectiva")
      .map((s) => ({ reps: s.reps, weight: s.weight, kg: parseKg(s.weight), done: completed || doneSets.has(s.id) }))
    : [{ reps: ex.sets ? `${ex.sets} × ${ex.reps}` : ex.reps, weight: ex.weight, kg: parseKg(ex.weight), done: completed }];

  // La serie hecha más pesada
  let kg: number | null = null;
  let kgReps = "";
  let kgSource: ExerciseSession["kgSource"] = null;
  sets.forEach((s) => {
    if (s.done && s.kg !== null && (kg === null || s.kg > kg)) {
      kg = s.kg;
      kgReps = hasSetDetail ? s.reps : ex.reps;
      kgSource = "series";
    }
  });

  const fb = feedback?.exercises.find((e) => e.exerciseId === ex.id);
  const usedKg = fb ? parseKg(fb.weightUsed) : null;
  if (usedKg !== null && (kg === null || usedKg > kg)) {
    kg = usedKg;
    kgReps = "";
    kgSource = "feedback";
  }

  return {
    date: block.date,
    blockId: block.id,
    sessionType: block.sessionType,
    name: ex.name.trim(),
    completed,
    sets,
    hasSetDetail,
    setsDone: sets.filter((s) => s.done).length,
    kg,
    kgReps,
    kgSource,
    weightUsed: fb?.weightUsed ?? "",
    feel: fb?.feel ?? null,
    newWeight: fb ? isNewWeight(fb) : false,
    sessionNotes: feedback?.notes ?? "",
  };
}

// Historial por ejercicio con las sesiones hasta `today` (las futuras no cuentan).
// Ordenado por la sesión más reciente primero.
export function buildExerciseHistory(
  blocks: DailyBlock[],
  logsByDate: Record<string, SessionLog>,
  feedbackByDate: Record<string, SessionFeedback>,
  today: string,
): ExerciseHistory[] {
  const byKey = new Map<string, ExerciseSession[]>();
  [...blocks]
    .filter((b) => b.date <= today)
    .sort((a, b) => a.date.localeCompare(b.date))
    .forEach((block) => {
      (block.exercises ?? []).forEach((ex) => {
        if (!ex.name?.trim()) return;
        const key = exerciseKey(ex.name);
        if (!byKey.has(key)) byKey.set(key, []);
        byKey.get(key)!.push(sessionOf(block, ex, logsByDate[block.date], feedbackByDate[block.date]));
      });
    });

  return [...byKey.entries()]
    .map(([key, sessions]) => {
      let record: ExerciseRecord | null = null;
      let last: ExerciseHistory["last"] = null;
      const feels = { Liviano: 0, Justo: 0, Pesado: 0 };
      sessions.forEach((s) => {
        if (s.kg !== null) {
          if (!record || s.kg > record.kg) record = { kg: s.kg, date: s.date, reps: s.kgReps, source: s.kgSource! };
          last = { kg: s.kg, date: s.date };
        }
        if (s.feel && s.feel in feels) feels[s.feel as keyof typeof feels] += 1;
      });
      return {
        key,
        name: sessions[sessions.length - 1].name,
        sessions,
        planned: sessions.length,
        done: sessions.filter((s) => s.completed).length,
        record,
        last,
        feels,
        newWeights: sessions.filter((s) => s.newWeight).length,
      };
    })
    .sort((a, b) => b.sessions[b.sessions.length - 1].date.localeCompare(a.sessions[a.sessions.length - 1].date) || a.name.localeCompare(b.name));
}

export interface PeriodStats {
  planned: number;
  done: number;
  feels: ExerciseHistory["feels"];
  newWeights: number;
}

// Lo que pasó con un ejercicio dentro de un período (start null = desde el principio).
// null si el ejercicio no tuvo sesiones en ese período.
export function statsInPeriod(history: ExerciseHistory, start: string | null, end: string): PeriodStats | null {
  const sessions = history.sessions.filter((s) => (start === null || s.date >= start) && s.date <= end);
  if (sessions.length === 0) return null;
  const feels = { Liviano: 0, Justo: 0, Pesado: 0 };
  sessions.forEach((s) => {
    if (s.feel && s.feel in feels) feels[s.feel as keyof typeof feels] += 1;
  });
  return {
    planned: sessions.length,
    done: sessions.filter((s) => s.completed).length,
    feels,
    newWeights: sessions.filter((s) => s.newWeight).length,
  };
}
