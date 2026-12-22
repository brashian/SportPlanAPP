import { useCallback, useEffect, useMemo, useState } from "react";
import { collection, deleteDoc, doc, getDocs, query, setDoc, where } from "firebase/firestore";
import { db } from "../firebase";
import { BASE_GLOSSARY } from "../data/baseExercises";
import type { GlossaryExercise, GlossaryExerciseInput } from "../types/glossary";
import { mergeGlossary } from "../utils/glossary";

// Glosario del coach: lista inicial + sus copias editadas + los que cargó él.
// save y remove tiran el error para que lo muestre la pantalla que los llama.
export function useExerciseGlossary(coachId: string) {
  const [own, setOwn] = useState<GlossaryExercise[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setLoadError(false);
    getDocs(query(collection(db, "exercises"), where("coachId", "==", coachId)))
      .then((snap) => { if (!cancelled) setOwn(snap.docs.map((d) => ({ ...d.data(), id: d.id }) as GlossaryExercise)); })
      .catch((error) => {
        console.error("Error al cargar el glosario:", error);
        if (!cancelled) setLoadError(true);
      })
      .finally(() => { if (!cancelled) setIsLoading(false); });
    return () => { cancelled = true; };
  }, [coachId]);

  // `current` ausente = ejercicio nuevo. Editar uno de la lista inicial crea la copia del coach.
  const save = useCallback(async (input: GlossaryExerciseInput, current?: GlossaryExercise) => {
    const isBase = !!current && !current.coachId;
    const baseId = isBase ? current.id : current?.baseId;
    const ref = !current ? doc(collection(db, "exercises")) : doc(db, "exercises", isBase ? `${coachId}_${current.id}` : current.id);
    const saved: GlossaryExercise = {
      ...input, id: ref.id, coachId, ...(baseId ? { baseId } : {}), updatedAt: new Date().toISOString(),
    };
    await setDoc(ref, saved);
    setOwn((prev) => [...prev.filter((ex) => ex.id !== saved.id), saved]);
  }, [coachId]);

  // Borra un ejercicio propio. Si era una copia, vuelve a verse el original.
  const remove = useCallback(async (exercise: GlossaryExercise) => {
    await deleteDoc(doc(db, "exercises", exercise.id));
    setOwn((prev) => prev.filter((ex) => ex.id !== exercise.id));
  }, []);

  const exercises = useMemo(() => mergeGlossary(BASE_GLOSSARY, own), [own]);
  return { exercises, isLoading, loadError, save, remove };
}
