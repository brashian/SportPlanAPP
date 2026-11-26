import { useMemo, useState, type FormEvent } from "react";
import { Check, Loader2 } from "lucide-react";
import ModalShell from "../../shared/ModalShell";
import FormErrorAlert from "../../shared/FormErrorAlert";
import { TEST_SUGGESTIONS, type AthleteTest, type TestKind } from "../../../types/models";
import { MAX_TEST_REPS, normalizeTestName, usedTestNames } from "../../../utils/athleteTests";
import type { AthleteTestInput } from "../../../hooks/useAthleteTests";

interface Props {
  tests: AthleteTest[]; // para sugerir nombres ya usados con este atleta
  existing?: AthleteTest; // edición
  onSave: (input: AthleteTestInput, existing?: AthleteTest) => Promise<unknown>;
  onClose: () => void;
}

const inputClass = "w-full bg-[var(--ink-800)] border border-[var(--line-800)] text-[var(--mist-100)] font-bold rounded-xl p-3.5 focus:ring-4 focus:ring-[var(--signal-500)]/15 focus:border-[var(--signal-500)] outline-none transition-all placeholder-[var(--mist-500)]";
const labelClass = "block text-xs font-bold text-[var(--mist-500)] uppercase tracking-wider mb-2";

const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

// "72,5" → 72.5 · vacío o inválido → null
const toNumber = (v: string) => {
  const n = Number(v.trim().replace(",", "."));
  return v.trim() && Number.isFinite(n) && n > 0 ? n : null;
};
const numText = (n: number | null | undefined) => (n === null || n === undefined ? "" : String(n).replace(".", ","));

// Cargar o editar un testeo (fuerza xRM o salto)
export default function TestFormModal({ tests, existing, onSave, onClose }: Props) {
  const [kind, setKind] = useState<TestKind>(existing?.kind ?? "fuerza");
  const [exercise, setExercise] = useState(existing?.exercise ?? "");
  const [date, setDate] = useState(existing?.date ?? todayIso());
  const [reps, setReps] = useState(existing?.reps ?? 1);
  const [weight, setWeight] = useState(numText(existing?.weightKg));
  const [cm, setCm] = useState(numText(existing?.valueCm));
  const [notes, setNotes] = useState(existing?.notes ?? "");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastSaved, setLastSaved] = useState<string | null>(null);

  // Sugerencias: primero las que ya usó este atleta, después las comunes
  const suggestions = useMemo(() => {
    const used = usedTestNames(tests, kind);
    const seen = new Set(used.map(normalizeTestName));
    return [...used, ...TEST_SUGGESTIONS[kind].filter((s) => !seen.has(normalizeTestName(s)))];
  }, [tests, kind]);

  const submit = async (addAnother: boolean) => {
    setError(null);
    if (!exercise.trim()) return setError(kind === "fuerza" ? "Indicá el ejercicio." : "Indicá la prueba.");
    if (!date) return setError("Indicá la fecha del testeo.");
    const weightKg = kind === "fuerza" ? toNumber(weight) : null;
    const valueCm = kind === "salto" ? toNumber(cm) : null;
    if (kind === "fuerza" && weightKg === null) return setError("Indicá los kg levantados.");
    if (kind === "salto" && valueCm === null) return setError("Indicá el resultado en cm.");

    const input: AthleteTestInput = {
      kind,
      exercise: exercise.trim(),
      date,
      reps: kind === "fuerza" ? reps : null,
      weightKg,
      valueCm,
      notes: notes.trim(),
    };
    setIsSaving(true);
    try {
      await onSave(input, existing);
      if (!addAnother) return onClose();
      // Mismo día y tipo: se limpia el resto para cargar el siguiente
      setLastSaved(`${input.exercise} · ${kind === "fuerza" ? `${reps}RM ${weight} kg` : `${cm} cm`}`);
      setExercise("");
      setWeight("");
      setCm("");
      setReps(1);
      setNotes("");
    } catch (err) {
      console.error("Error al guardar el testeo:", err);
      setError("No se pudo guardar el testeo. Revisá la conexión y probá de nuevo.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submit(false);
  };

  return (
    <ModalShell
      onClose={onClose}
      labelledBy="test-form-title"
      zIndexClassName="z-[60]"
      panelClassName="max-w-lg p-5 sm:p-8 max-h-[90dvh] overflow-y-auto custom-scrollbar overscroll-contain"
    >
      {(close) => (
        <>
          <h2 id="test-form-title" className="text-2xl font-display font-bold text-[var(--mist-100)] mb-6 uppercase tracking-wide">
            {existing ? "Editar testeo" : "Nuevo testeo"}
          </h2>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div role="radiogroup" aria-label="Tipo de testeo" className="grid grid-cols-2 gap-2 p-1 bg-[var(--ink-950)] border border-[var(--line-800)] rounded-xl">
              {(["fuerza", "salto"] as TestKind[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={kind === k}
                  onClick={() => { setKind(k); setError(null); }}
                  className={`py-2.5 rounded-lg text-sm font-display font-bold uppercase tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-500)] ${
                    kind === k ? "bg-[var(--signal-500)] text-[var(--ink-950)]" : "text-[var(--mist-300)] hover:bg-[var(--ink-800)]"
                  }`}
                >
                  {k === "fuerza" ? "Fuerza (xRM)" : "Salto"}
                </button>
              ))}
            </div>

            <div>
              <label htmlFor="test-exercise" className={labelClass}>{kind === "fuerza" ? "Ejercicio" : "Prueba"} *</label>
              <input
                id="test-exercise"
                list="test-suggestions"
                value={exercise}
                onChange={(e) => setExercise(e.target.value)}
                placeholder={kind === "fuerza" ? "Ej: Sentadilla" : "Ej: CMJ"}
                className={inputClass}
                autoComplete="off"
              />
              <datalist id="test-suggestions">
                {suggestions.map((s) => <option key={s} value={s} />)}
              </datalist>
            </div>

            <div>
              <label htmlFor="test-date" className={labelClass}>Fecha del testeo *</label>
              <input id="test-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
            </div>

            {kind === "fuerza" ? (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="test-reps" className={labelClass}>Repeticiones (RM)</label>
                  <select id="test-reps" value={reps} onChange={(e) => setReps(Number(e.target.value))} className={inputClass}>
                    {Array.from({ length: MAX_TEST_REPS }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}RM</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="test-weight" className={labelClass}>Carga (kg) *</label>
                  <input id="test-weight" inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="Ej: 120" className={inputClass} />
                </div>
              </div>
            ) : (
              <div>
                <label htmlFor="test-cm" className={labelClass}>Resultado (cm) *</label>
                <input id="test-cm" inputMode="decimal" value={cm} onChange={(e) => setCm(e.target.value)} placeholder="Ej: 42,5" className={inputClass} />
              </div>
            )}

            <div>
              <label htmlFor="test-notes" className={labelClass}>Notas</label>
              <textarea
                id="test-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Condiciones, técnica, molestias..."
                className={`${inputClass} font-medium`}
              />
            </div>

            <FormErrorAlert message={error} />
            {lastSaved && !error && (
              <p role="status" className="flex items-center gap-2 text-sm font-semibold text-[var(--pulse-500)]">
                <Check size={16} /> Guardado: {lastSaved}. Cargá el siguiente.
              </p>
            )}

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button type="button" onClick={close} className="sm:flex-1 bg-[var(--ink-800)] hover:bg-[var(--line-800)] text-[var(--mist-100)] font-bold py-3.5 rounded-xl transition-all active:scale-95">
                {lastSaved ? "Listo" : "Cancelar"}
              </button>
              {!existing && (
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => void submit(true)}
                  className="sm:flex-1 border border-[var(--signal-500)]/50 text-[var(--signal-500)] hover:bg-[var(--signal-500)]/10 font-bold py-3.5 rounded-xl disabled:opacity-40 transition-all active:scale-95"
                >
                  Guardar y cargar otro
                </button>
              )}
              <button type="submit" disabled={isSaving} className="sm:flex-1 bg-[var(--signal-500)] hover:bg-[var(--signal-600)] text-[var(--ink-950)] font-display font-bold uppercase tracking-wide py-3.5 rounded-xl disabled:opacity-40 transition-all active:scale-95 flex items-center justify-center gap-2">
                {isSaving && <Loader2 size={16} className="animate-spin" />} Guardar
              </button>
            </div>
          </form>
        </>
      )}
    </ModalShell>
  );
}
