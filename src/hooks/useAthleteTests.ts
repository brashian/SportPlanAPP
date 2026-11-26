import { useCallback, useEffect, useState } from "react";
import { collection, deleteDoc, doc, getDocs, query, setDoc, where } from "firebase/firestore";
import { db } from "../firebase";
import type { AthleteTest } from "../types/models";

export type AthleteTestInput = Omit<AthleteTest, "id" | "athleteId" | "coachId" | "createdAt" | "updatedAt">;

// Testeos físicos de un atleta. Lo usan el coach (carga, edita y borra) y el
// atleta (solo lectura). coachId: pasarlo desde el lado coach; las reglas de
// Firestore exigen ese filtro para listar. Sin coachId solo se puede leer.
export function useAthleteTests(athleteId?: string, coachId?: string) {
  const [tests, setTests] = useState<AthleteTest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    // Descarta la respuesta de un atleta anterior si se navega rápido entre perfiles
    let cancelled = false;
    async function load() {
      if (!athleteId) return;
      setIsLoading(true);
      setLoadError(false);
      try {
        const filters = [where("athleteId", "==", athleteId)];
        if (coachId) filters.push(where("coachId", "==", coachId));
        const snap = await getDocs(query(collection(db, "athleteTests"), ...filters));
        if (!cancelled) setTests(snap.docs.map((d) => d.data() as AthleteTest));
      } catch (error) {
        if (cancelled) return;
        console.error("Error al traer los testeos:", error);
        setLoadError(true);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [athleteId, coachId]);

  // Alta (sin id) o edición (con id). Si Firestore falla, el error sube al formulario.
  const saveTest = useCallback(async (input: AthleteTestInput, existing?: AthleteTest) => {
    if (!athleteId || !coachId) throw new Error("Solo el coach puede cargar testeos");
    const now = new Date().toISOString();
    const ref = existing ? doc(db, "athleteTests", existing.id) : doc(collection(db, "athleteTests"));
    const test: AthleteTest = {
      ...input,
      id: ref.id,
      athleteId,
      coachId,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    await setDoc(ref, test);
    setTests((prev) => [...prev.filter((t) => t.id !== test.id), test]);
    return test;
  }, [athleteId, coachId]);

  const deleteTest = useCallback(async (id: string) => {
    await deleteDoc(doc(db, "athleteTests", id));
    setTests((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return { tests, isLoading, loadError, saveTest, deleteTest };
}
