import { useState } from "react";
import { ChevronDown, Timer, X } from "lucide-react";
import type { Exercise } from "../../../types/models";
import { removeSetsDetail, setLabels, updateSet } from "./exerciseSets";

interface Props {
  exercise: Exercise;
  onChange: (exercise: Exercise) => void;
}

const inputClass =
  "w-full bg-[var(--ink-950)] border border-[var(--line-800)] rounded-lg px-2.5 py-2 text-sm font-bold text-[var(--mist-100)] outline-none focus:border-[var(--signal-500)] placeholder-[var(--mist-500)]";

// Detalle serie a serie de un ejercicio (lo usan los 3 editores del coach).
// Se despliega cuando el campo "Series" tiene un número.
export default function ExerciseSetsEditor({ exercise, onChange }: Props) {
  const [isOpen, setIsOpen] = useState(true);
  const sets = exercise.setsDetail ?? [];
  if (sets.length === 0) return null;

  const labels = setLabels(sets);
  const approxCount = sets.filter((s) => s.type === "aproximacion").length;
  const name = exercise.name || "este ejercicio";

  return (
    <div className="ml-2 mr-2 mb-2 -mt-2 bg-[var(--ink-950)]/60 border border-t-0 border-[var(--line-800)] rounded-b-xl px-3 pb-3 pt-2">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          aria-expanded={isOpen}
          className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--mist-300)] hover:text-[var(--mist-100)] py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-500)] rounded"
        >
          <ChevronDown size={14} className={`transition-transform ${isOpen ? "" : "-rotate-90"}`} />
          {sets.length} series · {approxCount} aprox · {sets.length - approxCount} efectivas
        </button>
        <button
          type="button"
          onClick={() => onChange(removeSetsDetail(exercise))}
          title="Quitar el detalle por serie"
          className="flex items-center gap-1 text-[11px] font-bold text-[var(--mist-500)] hover:text-red-400 px-2 py-1 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
        >
          <X size={12} /> Quitar detalle
        </button>
      </div>

      {isOpen && (
        <div className="mt-2 space-y-1.5" role="group" aria-label={`Series de ${name}`}>
          <div className="grid grid-cols-[90px_110px_1fr_1fr_120px] gap-2 px-1 text-[10px] font-black uppercase tracking-widest text-[var(--mist-500)]">
            <span>Serie</span><span>Tipo</span><span>Reps</span><span>Peso</span><span>Descanso</span>
          </div>
          {sets.map((set, i) => {
            const isApprox = set.type === "aproximacion";
            return (
              <div key={set.id} className="grid grid-cols-[90px_110px_1fr_1fr_120px] gap-2 items-center">
                <span className={`text-xs font-black uppercase tracking-wide ${isApprox ? "text-[var(--mist-500)]" : "text-[var(--signal-500)]"}`}>
                  {labels[i]}
                </span>
                <button
                  type="button"
                  onClick={() => onChange(updateSet(exercise, set.id, { type: isApprox ? "efectiva" : "aproximacion" }))}
                  aria-label={`Serie ${i + 1} de ${name}: ${isApprox ? "aproximación" : "efectiva"}. Cambiar tipo`}
                  className={`px-2 py-2 rounded-lg text-xs font-bold border transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-500)] ${
                    isApprox
                      ? "bg-[var(--ink-800)] border-[var(--line-800)] text-[var(--mist-300)]"
                      : "bg-[var(--signal-500)]/15 border-[var(--signal-500)]/40 text-[var(--signal-500)]"
                  }`}
                >
                  {isApprox ? "Aproximación" : "Efectiva"}
                </button>
                <input
                  type="text"
                  aria-label={`Repeticiones de la serie ${i + 1}`}
                  value={set.reps}
                  onChange={(e) => onChange(updateSet(exercise, set.id, { reps: e.target.value }))}
                  placeholder="10"
                  className={`${inputClass} text-center`}
                />
                <input
                  type="text"
                  aria-label={`Peso de la serie ${i + 1}`}
                  value={set.weight}
                  onChange={(e) => onChange(updateSet(exercise, set.id, { weight: e.target.value }))}
                  placeholder="40 kg"
                  className={inputClass}
                />
                <label className="relative flex items-center">
                  <Timer size={14} className="absolute left-2.5 text-[var(--mist-500)] pointer-events-none" />
                  <input
                    type="number"
                    min={0}
                    step={15}
                    inputMode="numeric"
                    aria-label={`Descanso en segundos después de la serie ${i + 1}`}
                    value={set.restSeconds ?? ""}
                    onChange={(e) => {
                      const n = parseInt(e.target.value, 10);
                      onChange(updateSet(exercise, set.id, { restSeconds: Number.isFinite(n) && n > 0 ? n : null }));
                    }}
                    placeholder="90"
                    className={`${inputClass} pl-8 pr-7`}
                  />
                  <span className="absolute right-2.5 text-xs font-bold text-[var(--mist-500)] pointer-events-none">s</span>
                </label>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
