import { doc, getDoc } from "firebase/firestore";
import { db } from "../firebase";
import type { DailyBlock, Mesocycle } from "../types/models";

// Trae los bloques diarios de varios mesociclos en paralelo (un documento por mesociclo)
export async function fetchBlocksFor(mesos: Pick<Mesocycle, "id">[]) {
  const result: Record<string, DailyBlock[]> = {};
  await Promise.all(mesos.map(async (meso) => {
    const docSnap = await getDoc(doc(db, "mesocycleBlocks", meso.id));
    result[meso.id] = docSnap.exists() && docSnap.data().blocks ? Object.values(docSnap.data().blocks) : [];
  }));
  return result;
}

// Versión de los bloques: sube cada vez que el coach guarda sesiones, así las
// cachés que dependen de ellos (ej. Rendimiento) saben que quedaron viejas.
let blocksVersion = 0;
export const getBlocksVersion = () => blocksVersion;
export function markBlocksChanged() { blocksVersion += 1; }
