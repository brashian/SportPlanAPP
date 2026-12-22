import type { ExerciseCategory, GlossaryExercise, GlossaryExerciseInput } from "../types/glossary";
import { normalizeTestName } from "./athleteTests";

// "Salto con contramovimiento (CMJ)" → "salto-con-contramovimiento-cmj"
export function slugify(name: string): string {
  return normalizeTestName(name).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

// Lo que ve un coach: la lista inicial con sus copias en lugar de los originales,
// más los ejercicios que cargó él.
export function mergeGlossary(base: readonly GlossaryExercise[], own: readonly GlossaryExercise[]): GlossaryExercise[] {
  const baseIds = new Set(base.map((ex) => ex.id));
  const copies = new Map(own.filter((ex) => ex.baseId && baseIds.has(ex.baseId)).map((ex) => [ex.baseId, ex]));
  const created = own.filter((ex) => !ex.baseId || !baseIds.has(ex.baseId));
  return [...base.map((ex) => copies.get(ex.id) ?? ex), ...created]
    .sort((a, b) => a.name.localeCompare(b.name, "es"));
}

// Busca en el nombre y en las variantes, sin importar mayúsculas ni acentos
export function filterGlossary(list: readonly GlossaryExercise[], search: string, category: ExerciseCategory | null): GlossaryExercise[] {
  const words = normalizeTestName(search).split(" ").filter(Boolean);
  return list.filter((ex) => {
    if (category && ex.category !== category) return false;
    return [ex.name, ...ex.variants.map((v) => v.name)].some((name) => {
      const n = normalizeTestName(name);
      return words.every((word) => n.includes(word));
    });
  });
}

const isWebUrl = (url: string) => /^https?:\/\/\S+$/i.test(url);

// Limpia lo que escribió el coach. Devuelve el error a mostrar o los datos listos para guardar.
export function cleanGlossaryInput(input: GlossaryExerciseInput): { error: string } | { data: GlossaryExerciseInput } {
  const name = input.name.trim();
  if (!name) return { error: "Ponele un nombre al ejercicio." };
  const variants = input.variants
    .map((v) => ({ id: v.id, name: v.name.trim(), videoUrl: v.videoUrl.trim() }))
    .filter((v) => v.name || v.videoUrl);
  if (variants.some((v) => !v.name)) return { error: "Hay una variante con video pero sin nombre." };
  const videoUrl = input.videoUrl.trim();
  if ([videoUrl, ...variants.map((v) => v.videoUrl)].some((url) => url && !isWebUrl(url))) {
    return { error: "Los links de video tienen que empezar con https://" };
  }
  return { data: { name, category: input.category, description: input.description.trim(), videoUrl, variants } };
}
