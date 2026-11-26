import type { FormEvent, ReactNode } from "react";
import { Loader2 } from "lucide-react";
import ModalShell from "../../shared/ModalShell";
import { LATERALITIES, type Laterality } from "../../../types/models";
import type { AthleteFormData } from "./types";

interface EditAthleteModalProps {
  formData: AthleteFormData;
  onChange: (data: AthleteFormData) => void;
  isSubmitting: boolean;
  onSubmit: (e: FormEvent) => void;
  onClose: () => void;
}

const inputClass = "w-full bg-[var(--ink-800)] border border-[var(--line-800)] text-[var(--mist-100)] font-bold rounded-xl p-3.5 focus:ring-4 focus:ring-[var(--signal-500)]/15 focus:border-[var(--signal-500)] outline-none transition-all placeholder-[var(--mist-500)]";
const labelClass = "block text-xs font-bold text-[var(--mist-500)] uppercase tracking-wider mb-2";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-4">
      <legend className="text-sm font-display font-bold text-[var(--signal-500)] uppercase tracking-wide mb-3">{title}</legend>
      {children}
    </fieldset>
  );
}

// Editar la ficha completa del atleta (datos personales, contacto, deportivo, físico y salud)
export default function EditAthleteModal({ formData, onChange, isSubmitting, onSubmit, onClose }: EditAthleteModalProps) {
  const set = <K extends keyof AthleteFormData>(key: K, value: AthleteFormData[K]) => onChange({ ...formData, [key]: value });

  const text = (key: keyof AthleteFormData, label: string, options: { required?: boolean; type?: string; placeholder?: string; inputMode?: "numeric" | "decimal" | "tel" } = {}) => (
    <div>
      <label htmlFor={`athlete-${key}`} className={labelClass}>{label}{options.required ? " *" : ""}</label>
      <input
        id={`athlete-${key}`}
        required={options.required}
        type={options.type ?? "text"}
        inputMode={options.inputMode}
        placeholder={options.placeholder}
        value={formData[key] as string}
        onChange={(e) => set(key, e.target.value as never)}
        className={inputClass}
      />
    </div>
  );

  const laterality = (key: "dominantHand" | "dominantFoot", label: string) => (
    <div>
      <label htmlFor={`athlete-${key}`} className={labelClass}>{label}</label>
      <select
        id={`athlete-${key}`}
        value={formData[key]}
        onChange={(e) => set(key, e.target.value as Laterality | "")}
        className={inputClass}
      >
        <option value="">Sin cargar</option>
        {LATERALITIES.map((l) => <option key={l} value={l}>{l}</option>)}
      </select>
    </div>
  );

  return (
    <ModalShell
      onClose={onClose}
      labelledBy="edit-athlete-title"
      zIndexClassName="z-[60]"
      panelClassName="max-w-2xl p-5 sm:p-8 max-h-[90dvh] overflow-y-auto custom-scrollbar overscroll-contain"
    >
      {(close) => (
        <>
          <h2 id="edit-athlete-title" className="text-2xl font-display font-bold text-[var(--mist-100)] mb-6 uppercase tracking-wide">Editar Perfil</h2>
          <form onSubmit={onSubmit} className="space-y-8">
            <Section title="Datos personales">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {text("firstName", "Nombre", { required: true })}
                {text("lastName", "Apellido", { required: true })}
                {text("dni", "DNI", { inputMode: "numeric", placeholder: "Ej: 40123456" })}
                {text("birthDate", "Fecha de nacimiento", { type: "date" })}
              </div>
            </Section>

            <Section title="Contacto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {text("phone", "Teléfono", { type: "tel", inputMode: "tel", placeholder: "+54 9 11 ..." })}
                {text("email", "Email de acceso", { type: "email", placeholder: "atleta@correo.com" })}
                {text("emergencyContactName", "Contacto de emergencia", { placeholder: "Nombre y vínculo" })}
                {text("emergencyContactPhone", "Teléfono de emergencia", { type: "tel", inputMode: "tel" })}
              </div>
            </Section>

            <Section title="Deportivo">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {text("sport", "Deporte o categoría", { required: true })}
                {text("position", "Posición o puesto", { placeholder: "Ej: Armadora" })}
                {laterality("dominantHand", "Mano dominante")}
                {laterality("dominantFoot", "Pie dominante")}
              </div>
            </Section>

            <Section title="Físico">
              <div className="grid grid-cols-2 gap-4">
                {text("heightCm", "Altura (cm)", { inputMode: "decimal", placeholder: "Ej: 178" })}
                {text("weightKg", "Peso (kg)", { inputMode: "decimal", placeholder: "Ej: 72,5" })}
              </div>
            </Section>

            <Section title="Salud">
              <div>
                <label htmlFor="athlete-healthNotes" className={labelClass}>Observaciones</label>
                <textarea
                  id="athlete-healthNotes"
                  rows={3}
                  value={formData.healthNotes}
                  onChange={(e) => set("healthNotes", e.target.value)}
                  placeholder="Lesiones, alergias, medicación..."
                  className={`${inputClass} font-medium`}
                />
              </div>
            </Section>

            <div className="flex gap-3 pt-2">
              <button type="button" onClick={close} className="flex-1 bg-[var(--ink-800)] hover:bg-[var(--line-800)] text-[var(--mist-100)] font-bold py-3.5 rounded-xl transition-all active:scale-95">Cancelar</button>
              <button type="submit" disabled={isSubmitting} className="flex-1 bg-[var(--signal-500)] hover:bg-[var(--signal-600)] text-[var(--ink-950)] font-display font-bold uppercase tracking-wide py-3.5 rounded-xl disabled:opacity-40 transition-all active:scale-95 flex items-center justify-center gap-2">
                {isSubmitting && <Loader2 size={16} className="animate-spin" />} Guardar
              </button>
            </div>
          </form>
        </>
      )}
    </ModalShell>
  );
}
