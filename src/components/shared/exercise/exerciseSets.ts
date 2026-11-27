import type { Exercise, ExerciseSet, SetType } from "../../../types/models";

// Funciones puras para el detalle serie a serie de un ejercicio.
// Mantienen siempre sincronizado el resumen (sets / reps / weight) que usan las
// pantallas que no conocen el detalle: calendario, feedback, ejercicios viejos.

export const MAX_SETS = 12;

let idCounter = 0;
const newSetId = () => `set-${Date.now().toString(36)}-${(idCounter++).toString(36)}`;

// "4" → 4. Cualquier cosa que no sea un entero entre 1 y MAX_SETS → null (sin detalle)
export function parseSetCount(value: string): number | null {
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const n = Number(trimmed);
  return n >= 1 && n <= MAX_SETS ? n : null;
}

function createSet(from: Partial<ExerciseSet> = {}): ExerciseSet {
  return {
    id: newSetId(),
    type: from.type ?? "efectiva",
    reps: from.reps ?? "",
    weight: from.weight ?? "",
    restSeconds: from.restSeconds ?? null,
  };
}

// Carga en kg si es un número ("70", "70 kg", "72,5"); null si es RIR, %, etc.
export const parseKg = (v: string): number | null => {
  const m = v.trim().replace(",", ".").match(/^(\d+(?:\.\d+)?)\s*(kg)?$/i);
  return m ? Number(m[1]) : null;
};
const numeric = parseKg;

// Resume los valores de las series EN SU ORDEN, para que reps y carga se lean por
// posición (10/8/6 · 60/70/80 = 10×60, 8×70, 6×80). Si son todos iguales, uno solo.
// Antes se ordenaban de menor a mayor cada uno por separado y la relación se invertía.
export function summarizeValues(values: string[]): string {
  const trimmed = values.map((v) => v.trim());
  const filled = trimmed.filter(Boolean);
  if (filled.length === 0) return "";
  if (filled.length === trimmed.length && new Set(filled).size === 1) return filled[0];
  return trimmed.map((v) => v || "-").join("/");
}

// Resumen del ejercicio a partir de sus series (las efectivas mandan; si no hay, todas)
function withSummary(ex: Exercise, setsDetail: ExerciseSet[]): Exercise {
  const effective = setsDetail.filter((s) => s.type === "efectiva");
  const base = effective.length > 0 ? effective : setsDetail;
  return {
    ...ex,
    setsDetail,
    sets: String(setsDetail.length),
    reps: summarizeValues(base.map((s) => s.reps)),
    weight: summarizeValues(base.map((s) => s.weight)),
  };
}

// El coach cambió el campo "Series". Con un número válido se crean/ajustan las
// series (sin perder las ya editadas); si no, solo cambia el texto y el detalle
// existente se conserva (ej. mientras borra para escribir otro número).
export function applySetCount(ex: Exercise, value: string): Exercise {
  const count = parseSetCount(value);
  if (count === null) return { ...ex, sets: value };

  const current = ex.setsDetail ?? [];
  let next: ExerciseSet[];
  if (current.length === 0) {
    next = Array.from({ length: count }, () => createSet({ reps: ex.reps, weight: ex.weight }));
  } else if (count <= current.length) {
    next = current.slice(0, count);
  } else {
    const last = current[current.length - 1];
    next = [...current, ...Array.from({ length: count - current.length }, () => createSet({ ...last }))];
  }
  return withSummary(ex, next);
}

export function updateSet(ex: Exercise, setId: string, patch: Partial<Omit<ExerciseSet, "id">>): Exercise {
  const next = (ex.setsDetail ?? []).map((s) => (s.id === setId ? { ...s, ...patch } : s));
  return withSummary(ex, next);
}

// Vuelve al ejercicio simple (sin detalle), conservando el resumen actual
export function removeSetsDetail(ex: Exercise): Exercise {
  const { setsDetail: _removed, ...rest } = ex;
  return rest;
}

// Peso de referencia para el feedback: el de la serie efectiva más pesada
export function plannedWeightOf(ex: Exercise): string {
  const effective = (ex.setsDetail ?? []).filter((s) => s.type === "efectiva" && s.weight.trim());
  if (effective.length === 0) return ex.weight || "";
  return effective.reduce((best, s) => ((numeric(s.weight) ?? -1) > (numeric(best.weight) ?? -1) ? s : best)).weight;
}

// 90 → "90 s" · 120 → "2 min" · 150 → "2 min 30 s"
export function formatRest(seconds: number | null): string {
  if (seconds === null || seconds <= 0) return "";
  if (seconds < 60) return `${seconds} s`;
  const min = Math.floor(seconds / 60);
  const sec = seconds % 60;
  return sec ? `${min} min ${sec} s` : `${min} min`;
}

// Etiqueta por serie: aproximaciones y efectivas se numeran por separado
export function setLabels(sets: ExerciseSet[]): string[] {
  let approx = 0;
  let effective = 0;
  return sets.map((s) => (s.type === "aproximacion" ? `Aprox ${++approx}` : `Serie ${++effective}`));
}

export const SET_TYPE_LABEL: Record<SetType, string> = { aproximacion: "Aprox", efectiva: "Efectiva" };
