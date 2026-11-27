import { collection, doc, getDoc, getDocs, query, where, writeBatch, type DocumentReference } from "firebase/firestore";
import { db } from "../firebase";
import { BATCH_LIMIT, chunk } from "../utils/chunk";

// Borra lo que generó el atleta al entrenar (progreso, racha y feedback).
// Va en tandas porque un atleta con mucho uso puede pasar el límite de un lote.
// Si falla a mitad de camino se puede reintentar: lo ya borrado no vuelve.
export async function deleteAthleteActivity(athleteId: string, coachId: string) {
  // El filtro por coachId lo exigen las reglas de Firestore para poder listar
  const [logsSnap, feedbackSnap, statsSnap] = await Promise.all([
    getDocs(query(collection(db, "sessionLogs"), where("athleteId", "==", athleteId), where("coachId", "==", coachId))),
    getDocs(query(collection(db, "sessionFeedback"), where("athleteId", "==", athleteId), where("coachId", "==", coachId))),
    getDoc(doc(db, "athleteStats", athleteId)),
  ]);

  const refs: DocumentReference[] = [
    ...logsSnap.docs.map((d) => d.ref),
    ...feedbackSnap.docs.map((d) => d.ref),
  ];
  if (statsSnap.exists() && statsSnap.data().coachId === coachId) refs.push(statsSnap.ref);

  for (const group of chunk(refs, BATCH_LIMIT)) {
    const batch = writeBatch(db);
    group.forEach((ref) => batch.delete(ref));
    await batch.commit();
  }
}
