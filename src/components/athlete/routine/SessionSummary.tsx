import { useState, type CSSProperties } from "react";
import { ArrowLeft, Check, ChevronRight, Loader2, Send, Trophy } from "lucide-react";
import { FATIGUE_LABELS, type SessionFeedback } from "../../../types/models";
import type { SaveFeedbackResult } from "../../../hooks/useSessionFeedback";
import type { FeedbackDraft } from "../SessionFeedbackForm";
import FormErrorAlert from "../../shared/FormErrorAlert";
import StreakCounter from "../StreakCounter";
import type { SessionStats } from "./sessionStats";

interface Props {
  stats: SessionStats;
  streak?: number;
  // true: se acaba de completar (con festejo) · false: entró desde el botón verde
  celebrate: boolean;
  existing?: SessionFeedback;
  onSendQuick: (draft: FeedbackDraft) => Promise<SaveFeedbackResult>;
  onDetail: (draft: FeedbackDraft) => void;
  onBackToRoutine: () => void;
  onClose: () => void;
}

const NOTES_MAX = 280;

// Partículas del festejo: dirección final de cada una (pocas, para no cargar el celular)
const CONFETTI = [
  { dx: -70, dy: -55, color: "var(--signal-500)" },
  { dx: 70, dy: -60, color: "var(--pulse-500)" },
  { dx: -95, dy: 5, color: "#fbbf24" },
  { dx: 95, dy: 0, color: "var(--signal-500)" },
  { dx: -50, dy: 55, color: "var(--pulse-500)" },
  { dx: 55, dy: 50, color: "#fbbf24" },
  { dx: 0, dy: -85, color: "#fbbf24" },
  { dx: 0, dy: 75, color: "var(--signal-500)" },
];

const chipBase = "rounded-xl text-xs font-bold border transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-500)]";
const chipIdle = "bg-[var(--ink-900)] border-[var(--line-800)] text-[var(--mist-300)] hover:border-[var(--mist-500)]";
const chipOn = "bg-[var(--signal-500)] border-[var(--signal-500)] text-[var(--ink-950)]";

// Vista de fin de sesión: festejo liviano, resumen y feedback rápido para el coach
export default function SessionSummary({
  stats, streak, celebrate, existing, onSendQuick, onDetail, onBackToRoutine, onClose,
}: Props) {
  const [rpe, setRpe] = useState<number | null>(existing?.rpe ?? null);
  const [fatigue, setFatigue] = useState<number | null>(existing?.fatigue ?? null);
  const [notes, setNotes] = useState(existing?.notes ?? "");
  const [isSending, setIsSending] = useState(false);
  const [sent, setSent] = useState<SaveFeedbackResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const draft: FeedbackDraft = { rpe, fatigue, notes: notes.trim() };
  const hasAnswer = rpe !== null || fatigue !== null || notes.trim() !== "";

  const handleSend = async () => {
    if (!hasAnswer) return;
    setError(null);
    setIsSending(true);
    try {
      setSent(await onSendQuick(draft));
    } catch (err) {
      console.error("Error al enviar el feedback rápido:", err);
      setError("No se pudo enviar. Probá de nuevo.");
    } finally {
      setIsSending(false);
    }
  };

  // Cualquier cambio después de enviar vuelve a habilitar el envío
  const edit = <T,>(setter: (v: T) => void) => (v: T) => { setter(v); setSent(null); };

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-6 custom-scrollbar overscroll-contain">
        {/* FESTEJO */}
        <div className="flex flex-col items-center text-center pt-2" role="status" aria-live="polite">
          <div className="relative w-20 h-20 flex items-center justify-center">
            {celebrate && CONFETTI.map((c, i) => (
              <span
                key={i}
                aria-hidden="true"
                className="animate-confetti absolute w-2 h-2 rounded-sm"
                style={{ backgroundColor: c.color, "--dx": `${c.dx}px`, "--dy": `${c.dy}px`, animationDelay: "0.15s" } as CSSProperties}
              />
            ))}
            <div className={`w-20 h-20 rounded-full bg-amber-400/15 border border-amber-400/40 flex items-center justify-center ${celebrate ? "animate-trophy-pop" : ""}`}>
              <Trophy size={38} className="text-amber-400" />
            </div>
          </div>
          <h3 className="font-display text-3xl font-bold text-[var(--mist-100)] mt-4">¡Sesión completada!</h3>
          <p className="text-sm text-[var(--mist-500)] mt-1">Buen trabajo. Un día más sumado.</p>
        </div>

        {/* RESUMEN */}
        <div className="grid grid-cols-2 gap-3">
          {stats.totalExercises > 0 && (
            <div className="bg-[var(--ink-900)] border border-[var(--line-800)] rounded-2xl p-3 text-center">
              <p className="font-display text-2xl font-bold text-[var(--mist-100)]">{stats.exercisesDone}/{stats.totalExercises}</p>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--mist-500)]">Ejercicios</p>
            </div>
          )}
          {stats.effectiveTotal > 0 && (
            <div className="bg-[var(--ink-900)] border border-[var(--line-800)] rounded-2xl p-3 text-center">
              <p className="font-display text-2xl font-bold text-[var(--mist-100)]">{stats.effectiveDone}/{stats.effectiveTotal}</p>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--mist-500)]">Series efectivas</p>
            </div>
          )}
          {!!streak && streak > 0 && (
            <div className="col-span-2 bg-[var(--ink-900)] border border-[var(--line-800)] rounded-2xl p-3 flex items-center gap-3 text-[var(--mist-100)]">
              <StreakCounter value={streak} status="done" />
              <div>
                <p className="font-bold text-[var(--mist-100)]">{streak === 1 ? "sesión seguida" : "sesiones seguidas"}</p>
                <p className="text-xs text-[var(--mist-500)]">Tu racha sigue viva.</p>
              </div>
            </div>
          )}
        </div>

        {/* FEEDBACK RÁPIDO */}
        <div className="space-y-4">
          <div>
            <h4 className="font-bold text-[var(--mist-100)]">Contale a tu coach en dos toques</h4>
            <p className="text-xs text-[var(--mist-500)]">Todo es opcional.</p>
          </div>

          <fieldset>
            <legend className="text-xs font-bold text-[var(--mist-500)] uppercase tracking-wider mb-2">Esfuerzo (RPE 1-10)</legend>
            <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
              {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={rpe === n}
                  onClick={() => edit(setRpe)(rpe === n ? null : n)}
                  className={`${chipBase} py-2.5 ${rpe === n ? chipOn : chipIdle}`}
                >
                  {n}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-xs font-bold text-[var(--mist-500)] uppercase tracking-wider mb-2">¿Cómo te sentís?</legend>
            <div className="flex flex-wrap gap-2">
              {FATIGUE_LABELS.map((label, i) => (
                <button
                  key={label}
                  type="button"
                  aria-pressed={fatigue === i + 1}
                  onClick={() => edit(setFatigue)(fatigue === i + 1 ? null : i + 1)}
                  className={`${chipBase} px-3 py-2 ${fatigue === i + 1 ? chipOn : chipIdle}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor="quick-feedback-notes" className="block text-xs font-bold text-[var(--mist-500)] uppercase tracking-wider mb-2">
              Comentario corto (opcional)
            </label>
            <textarea
              id="quick-feedback-notes"
              rows={2}
              maxLength={NOTES_MAX}
              value={notes}
              onChange={(e) => edit(setNotes)(e.target.value)}
              placeholder="Ej: me molestó la rodilla en la sentadilla"
              className="w-full bg-[var(--ink-900)] border border-[var(--line-800)] rounded-xl p-3 text-base sm:text-sm font-medium text-[var(--mist-100)] outline-none focus:border-[var(--signal-500)] focus:ring-1 focus:ring-[var(--signal-500)] placeholder-[var(--mist-500)]"
            />
            <p className="text-[11px] text-[var(--mist-500)] text-right">{notes.length}/{NOTES_MAX}</p>
          </div>

          <FormErrorAlert message={error} />

          <button
            type="button"
            onClick={handleSend}
            disabled={!hasAnswer || isSending || sent !== null}
            className={`w-full font-black py-3.5 rounded-xl transition-all active:scale-95 flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-500)] disabled:cursor-not-allowed ${
              sent ? "bg-[var(--pulse-500)] text-white" : "bg-[var(--signal-500)] hover:bg-[var(--signal-600)] text-white disabled:opacity-50"
            }`}
          >
            {isSending ? <Loader2 size={18} className="animate-spin" /> : sent ? <Check size={18} strokeWidth={3} /> : <Send size={18} />}
            {sent === "sent" ? "Enviado a tu coach" : sent === "queued" ? "Guardado, se envía con conexión" : existing ? "Actualizar feedback" : "Enviar a mi coach"}
          </button>

          <button
            type="button"
            onClick={() => onDetail(draft)}
            className="w-full text-sm font-bold text-[var(--signal-500)] hover:underline flex items-center justify-center gap-1 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-500)] rounded"
          >
            Detallar por ejercicio <ChevronRight size={16} />
          </button>
        </div>
      </div>

      <div className="shrink-0 p-3 sm:p-4 bg-[var(--ink-900)] border-t border-[var(--line-800)] flex gap-3 pb-6 sm:pb-4">
        <button
          type="button"
          onClick={onBackToRoutine}
          className="px-4 py-3.5 rounded-xl font-bold text-sm text-[var(--mist-100)] bg-[var(--ink-800)] hover:bg-[var(--line-800)] transition-colors active:scale-95 flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-500)]"
        >
          <ArrowLeft size={18} /> Rutina
        </button>
        <button
          type="button"
          onClick={onClose}
          className="flex-1 bg-[var(--pulse-500)] hover:brightness-95 text-white font-black py-3.5 rounded-xl transition-all shadow-lg active:scale-95 flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pulse-500)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ink-900)]"
        >
          <Check size={20} strokeWidth={3} /> Terminar
        </button>
      </div>
    </div>
  );
}
