import { useState, type FormEvent } from "react";
import { Loader2, Plus, Save, Trash2, X } from "lucide-react";
import ModalShell from "../../shared/ModalShell";
import FormErrorAlert from "../../shared/FormErrorAlert";
import { EXERCISE_CATEGORIES, type ExerciseCategory, type GlossaryExercise, type GlossaryExerciseInput } from "../../../types/glossary";
import { cleanGlossaryInput } from "../../../utils/glossary";

interface Props {
  exercise?: GlossaryExercise; // ausente = nuevo
  onSave: (input: GlossaryExerciseInput) => Promise<void>;
  onClose: () => void;
}

const inputClass = "w-full bg-[var(--ink-950)] border border-[var(--line-800)] text-[var(--mist-100)] font-medium rounded-xl p-3 outline-none focus:ring-1 focus:ring-[var(--signal-500)] focus:border-[var(--signal-500)] placeholder-[var(--mist-500)]";
const labelClass = "block text-xs font-bold text-[var(--mist-500)] uppercase tracking-wider mb-2";

export default function GlossaryFormModal({ exercise, onSave, onClose }: Props) {
  const [form, setForm] = useState<GlossaryExerciseInput>({
    name: exercise?.name ?? "",
    category: exercise?.category ?? EXERCISE_CATEGORIES[0],
    description: exercise?.description ?? "",
    videoUrl: exercise?.videoUrl ?? "",
    variants: exercise?.variants ?? [],
  });
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const updateVariant = (id: string, data: Partial<{ name: string; videoUrl: string }>) =>
    setForm((prev) => ({ ...prev, variants: prev.variants.map((v) => (v.id === id ? { ...v, ...data } : v)) }));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const result = cleanGlossaryInput(form);
    if ("error" in result) { setError(result.error); return; }
    setError(null);
    setIsSaving(true);
    try {
      await onSave(result.data);
    } catch (err) {
      // El formulario queda abierto con los datos para poder reintentar
      console.error("Error al guardar el ejercicio:", err);
      setError("No se pudo guardar el ejercicio. Revisá tu conexión y probá de nuevo.");
      setIsSaving(false);
    }
  };

  return (
    <ModalShell onClose={onClose} labelledBy="glossary-form-title" panelClassName="max-w-2xl flex flex-col max-h-[95vh] overflow-hidden">
      {(close) => (
        <>
          <div className="p-5 flex justify-between items-center gap-4 border-b border-[var(--line-800)] shrink-0">
            <div>
              <h2 id="glossary-form-title" className="font-display font-bold text-2xl text-[var(--mist-100)]">{exercise ? "Editar ejercicio" : "Nuevo ejercicio"}</h2>
              {exercise && !exercise.coachId && <p className="text-xs text-[var(--mist-500)] font-medium mt-1">Se guarda como tu copia. Los demás coaches siguen viendo el original.</p>}
            </div>
            <button type="button" onClick={close} aria-label="Cerrar formulario" className="p-2 bg-[var(--ink-800)] hover:bg-[var(--line-800)] rounded-full text-[var(--mist-100)]"><X size={18} /></button>
          </div>

          <form id="glossaryForm" onSubmit={handleSubmit} className="p-5 space-y-5 overflow-y-auto flex-1 custom-scrollbar">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="glossary-name" className={labelClass}>Nombre</label>
                <input id="glossary-name" type="text" placeholder="Ej: Sentadilla" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} />
              </div>
              <div>
                <label htmlFor="glossary-category" className={labelClass}>Categoría</label>
                <select id="glossary-category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as ExerciseCategory })} className={inputClass}>
                  {EXERCISE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="glossary-description" className={labelClass}>Descripción corta</label>
              <textarea id="glossary-description" rows={2} maxLength={300} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={inputClass} />
            </div>
            <div>
              <label htmlFor="glossary-video" className={labelClass}>Link del video</label>
              <input id="glossary-video" type="text" inputMode="url" placeholder="https://youtu..." value={form.videoUrl} onChange={(e) => setForm({ ...form, videoUrl: e.target.value })} className={inputClass} />
            </div>

            <div>
              <div className="flex justify-between items-center mb-3">
                <h3 className={`${labelClass} mb-0`}>Variantes</h3>
                <button type="button" onClick={() => setForm((prev) => ({ ...prev, variants: [...prev.variants, { id: Date.now().toString(), name: "", videoUrl: "" }] }))} className="bg-[var(--ink-800)] hover:bg-[var(--line-800)] text-[var(--mist-100)] font-bold py-2 px-4 rounded-xl text-xs flex items-center gap-2">
                  <Plus size={14} /> Agregar variante
                </button>
              </div>
              {form.variants.length === 0 ? (
                <p className="p-4 border border-dashed border-[var(--line-800)] rounded-xl text-center text-sm text-[var(--mist-500)]">Sin variantes.</p>
              ) : (
                <ul className="space-y-3">
                  {form.variants.map((v) => (
                    <li key={v.id} className="flex gap-2 items-start">
                      <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input type="text" aria-label="Nombre de la variante" placeholder="Ej: Sentadilla frontal" value={v.name} onChange={(e) => updateVariant(v.id, { name: e.target.value })} className={inputClass} />
                        <input type="text" inputMode="url" aria-label="Link del video de la variante" placeholder="https://youtu..." value={v.videoUrl} onChange={(e) => updateVariant(v.id, { videoUrl: e.target.value })} className={inputClass} />
                      </div>
                      <button type="button" aria-label={`Quitar variante ${v.name || "sin nombre"}`} onClick={() => setForm((prev) => ({ ...prev, variants: prev.variants.filter((x) => x.id !== v.id) }))} className="p-3 bg-[var(--ink-800)] hover:bg-red-500/20 text-[var(--mist-500)] hover:text-red-400 rounded-xl"><Trash2 size={18} /></button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </form>

          {error && <div className="px-5 pb-4"><FormErrorAlert message={error} /></div>}
          <div className="p-5 border-t border-[var(--line-800)] flex justify-end gap-3 shrink-0">
            <button type="button" onClick={close} className="px-6 py-3 bg-[var(--ink-800)] hover:bg-[var(--line-800)] rounded-xl font-bold text-sm text-[var(--mist-100)]">Cancelar</button>
            <button type="submit" form="glossaryForm" disabled={isSaving} className="px-8 py-3 bg-[var(--signal-500)] hover:bg-[var(--signal-600)] text-[var(--ink-950)] rounded-xl font-black text-sm flex items-center gap-2 disabled:opacity-50">
              {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} Guardar ejercicio
            </button>
          </div>
        </>
      )}
    </ModalShell>
  );
}
