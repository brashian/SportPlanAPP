import { forwardRef } from "react";
import type { DailyBlock, Exercise } from "../../../types/models";
import { formatWeight } from "./ExerciseCard";

interface Props {
  block: DailyBlock;
  exercises: Exercise[];
}

// OCULTO: contenido que se exporta a PDF desde la rutina del atleta. A propósito
// queda blanco/negro (no sigue el tema ink/mist/signal): es lo que se imprime, y
// un PDF de entrenamiento se lee mejor y ahorra tinta en blanco y negro clásico.
const RoutinePrintView = forwardRef<HTMLDivElement, Props>(function RoutinePrintView({ block, exercises }, ref) {
  return (
    <div className="hidden">
      <div ref={ref} className="bg-white text-black p-8" style={{ width: "210mm", minHeight: "297mm" }}>
        <div className="border-b-4 border-blue-600 pb-4 mb-8 flex justify-between items-end">
          <div>
            <h1 className="text-4xl font-black uppercase tracking-tight">{block.sessionType}</h1>
            <p className="text-gray-500 mt-2 font-medium">Fecha: {block.date.split("-").reverse().join("/")} | Volumen: {block.volume}</p>
          </div>
        </div>
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-100 border-b-2 border-gray-300 text-sm uppercase text-gray-600">
              <th className="p-3 font-bold w-16 text-center">BLQ</th>
              <th className="p-3 font-bold">Ejercicio</th>
              <th className="p-3 font-bold">Series x Reps</th>
              <th className="p-3 font-bold">Carga</th>
            </tr>
          </thead>
          <tbody>
            {exercises.map((ex) => (
              <tr key={ex.id} className="border-b border-gray-200">
                <td className="p-3 font-bold text-center text-blue-600">{ex.groupId || "-"}</td>
                <td className="p-3 font-medium text-gray-800">{ex.name}</td>
                <td className="p-3 text-gray-600 font-semibold">{ex.sets ? `${ex.sets} x ${ex.reps}` : ex.reps}</td>
                <td className="p-3 text-gray-600 font-semibold">{formatWeight(ex.weight) || "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
});

export default RoutinePrintView;
