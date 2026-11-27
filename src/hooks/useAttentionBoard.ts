import { useEffect, useMemo, useState } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { auth, db } from "../firebase";
import type { Athlete, SessionFeedback } from "../types/models";
import { fetchBlocksFor } from "../services/blocks";
import { toLocalIso } from "../utils/streak";
import { athleteAttention, attentionWindow, needsAttention, type AthleteAttention } from "../utils/attention";

export interface AttentionItem {
  athlete: Athlete;
  attention: AthleteAttention;
}

// Datos del panel "Requiere atención" de Mis Atletas. Cada parte se carga por
// separado: si una falla, el resto se muestra igual.
// - Feedback sin ver (también da el contador de cada tarjeta)
// - Sesiones planificadas de los mesociclos que tocan la semana próxima
export function useAttentionBoard(athletes: Athlete[], areMacrosLoading: boolean) {
  const [unseen, setUnseen] = useState<SessionFeedback[]>([]);
  const [plannedByAthlete, setPlannedByAthlete] = useState<Record<string, string[]> | null>(null);
  const win = useMemo(() => attentionWindow(toLocalIso(new Date())), []);

  // Feedback sin ver: una sola consulta para toda la lista
  useEffect(() => {
    let cancelled = false;
    async function load() {
      const coachId = auth.currentUser?.uid;
      if (!coachId) return;
      try {
        const snap = await getDocs(query(collection(db, "sessionFeedback"), where("coachId", "==", coachId), where("seenByCoach", "==", false)));
        if (!cancelled) setUnseen(snap.docs.map((d) => d.data() as SessionFeedback));
      } catch (error) {
        // No es crítico: la lista se muestra igual, sin los badges
        if (!cancelled) console.error("Error al traer el feedback sin ver:", error);
      }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  // Mesociclos que tocan la semana próxima (clave estable para no recargar de más)
  const mesoOwners = useMemo(() => {
    const owners: Record<string, string> = {};
    athletes.forEach((a) => (a.macrocycles ?? []).forEach((macro) => (macro.mesocycles ?? []).forEach((meso) => {
      if (meso.endDate >= win.nextWeekStart && meso.startDate <= win.nextWeekEnd) owners[meso.id] = a.id;
    })));
    return owners;
  }, [athletes, win]);
  const mesoKey = Object.keys(mesoOwners).sort().join(",");

  useEffect(() => {
    if (areMacrosLoading) return;
    let cancelled = false;
    async function load() {
      try {
        const ids = mesoKey ? mesoKey.split(",") : [];
        const blocksByMeso = await fetchBlocksFor(ids.map((id) => ({ id })));
        const planned: Record<string, string[]> = {};
        Object.entries(blocksByMeso).forEach(([mesoId, blocks]) => {
          const athleteId = mesoOwners[mesoId];
          (planned[athleteId] ||= []).push(...blocks.map((b) => b.date));
        });
        if (!cancelled) setPlannedByAthlete(planned);
      } catch (error) {
        if (!cancelled) console.error("Error al traer las sesiones planificadas:", error);
      }
    }
    load();
    return () => { cancelled = true; };
    // mesoOwners cambia junto con mesoKey
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mesoKey, areMacrosLoading]);

  const unseenByAthlete = useMemo(() => {
    const counts: Record<string, number> = {};
    unseen.forEach((f) => { counts[f.athleteId] = (counts[f.athleteId] || 0) + 1; });
    return counts;
  }, [unseen]);

  const items = useMemo<AttentionItem[]>(() => {
    return athletes
      .map((athlete) => {
        const attention = athleteAttention(
          plannedByAthlete?.[athlete.id] ?? [],
          unseen.filter((f) => f.athleteId === athlete.id),
          win,
        );
        // Sin datos de planificación, ese aviso no se puede calcular: se apaga
        if (plannedByAthlete === null) attention.nextWeekEmpty = false;
        return { athlete, attention };
      })
      .filter((item) => needsAttention(item.attention));
  }, [athletes, plannedByAthlete, unseen, win]);

  return { items, unseenByAthlete };
}
