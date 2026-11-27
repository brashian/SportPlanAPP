import { Check, X } from "lucide-react";
import ModalShell from "../../../shared/ModalShell";
import type { ExerciseHistory } from "../../../../utils/exerciseHistory";

interface Props {
  history: ExerciseHistory;
  onClose: () => void;
}

const fmt = (n: number) => n.toLocaleString("es-AR", { maximumFractionDigits: 1 });
const toDmy = (iso: string) => iso.split("-").reverse().join("/");
// "100" → "100 kg"; "RIR 2" o "70%" quedan como los cargó el coach
const weightText = (set: { weight: string; kg: number | null }) => (set.kg !== null ? `${fmt(set.kg)} kg` : set.weight);

const FEEL_CLASS: Record<string, string> = {
  Liviano: "bg-[var(--pulse-500)]/15 text-[var(--pulse-500)]",
  Justo: "bg-[var(--signal-500)]/15 text-[var(--signal-500)]",
  Pesado: "bg-red-500/15 text-red-400",
  "No lo hice": "bg-[var(--ink-800)] text-[var(--mist-300)]",
};

// Historial completo de un ejercicio: sesión por sesión, lo planificado y lo que hizo
export default function ExerciseHistoryModal({ history, onClose }: Props) {
  const sessions = [...history.sessions].reverse();
  return (
    <ModalShell
      onClose={onClose}
      labelledBy="exercise-history-title"
      zIndexClassName="z-[60]"
      panelClassName="max-w-2xl p-5 sm:p-8 max-h-[90dvh] overflow-y-auto custom-scrollbar overscroll-contain"
    >
      {(close) => (
        <>
          <div className="flex items-start justify-between gap-3 mb-5">
            <div className="min-w-0">
              <h2 id="exercise-history-title" className="text-2xl font-display font-bold text-[var(--mist-100)] uppercase tracking-wide break-words">{history.name}</h2>
              <p className="text-sm text-[var(--mist-500)] mt-1">
                {history.done}/{history.planned} sesiones hechas
                {history.record && ` · Récord ${fmt(history.record.kg)} kg (${toDmy(history.record.date)})`}
              </p>
            </div>
            <button onClick={close} aria-label="Cerrar historial" className="p-2 rounded-full bg-[var(--ink-800)] hover:bg-[var(--line-800)] text-[var(--mist-100)] shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-500)]">
              <X size={18} />
            </button>
          </div>

          <ol className="space-y-3">
            {sessions.map((s) => (
              <li key={`${s.blockId}-${s.date}-${s.name}`} className="bg-[var(--ink-950)] border border-[var(--line-800)] rounded-2xl p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold text-[var(--mist-100)]">
                    {toDmy(s.date)} <span className="text-[var(--mist-500)] font-medium">· {s.sessionType}</span>
                  </p>
                  <span className={`inline-flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-lg ${s.completed ? "bg-[var(--pulse-500)]/15 text-[var(--pulse-500)]" : "bg-[var(--ink-800)] text-[var(--mist-300)]"}`}>
                    {s.completed ? <Check size={12} strokeWidth={3} /> : null}
                    {s.completed ? "Hecho" : s.hasSetDetail ? `${s.setsDone}/${s.sets.length} series` : "Sin marcar"}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {s.sets.map((set, i) => (
                    <span
                      key={i}
                      className={`text-xs font-semibold px-2 py-1 rounded-md border ${set.done ? "border-[var(--pulse-500)]/40 text-[var(--mist-100)]" : "border-[var(--line-800)] text-[var(--mist-500)]"}`}
                    >
                      {s.hasSetDetail ? `${set.reps || "-"} × ${weightText(set) || "-"}` : `${set.reps || "-"}${set.weight ? ` · ${weightText(set)}` : ""}`}
                    </span>
                  ))}
                </div>

                {(s.weightUsed || s.feel) && (
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    {s.weightUsed && (
                      <span className="text-[var(--mist-300)]">
                        Informó <strong className="text-[var(--mist-100)]">{s.weightUsed}</strong>
                        {s.newWeight && <span className="ml-1 text-xs font-bold text-amber-300">(peso nuevo)</span>}
                      </span>
                    )}
                    {s.feel && <span className={`text-xs font-bold px-2 py-0.5 rounded-md ${FEEL_CLASS[s.feel]}`}>{s.feel}</span>}
                  </div>
                )}
                {s.sessionNotes && <p className="text-sm text-[var(--mist-500)] italic break-words">"{s.sessionNotes}"</p>}
              </li>
            ))}
          </ol>
        </>
      )}
    </ModalShell>
  );
}
