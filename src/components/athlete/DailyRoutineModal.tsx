import React, { useState, useRef, useEffect, useCallback, useMemo, memo } from 'react';
import type { DailyBlock, Exercise, SessionFeedback } from '../../types/models';
import { X, Flame, Dumbbell, Trophy, Check, Download, Loader2, PlayCircle, MessageSquare, Timer, ChevronDown } from 'lucide-react';
import { formatRest, setLabels } from '../shared/exercise/exerciseSets';
import SessionFeedbackForm, { type FeedbackInput } from './SessionFeedbackForm';
import type { SaveFeedbackResult } from '../../hooks/useSessionFeedback';
import Toast, { type ToastState } from '../shared/Toast';

interface Props {
  block: DailyBlock;
  onClose: () => void;
  // Feedback ya enviado para este día (si existe, el formulario se precarga para editarlo)
  feedback?: SessionFeedback;
  onSaveFeedback: (input: FeedbackInput & { completedExerciseIds: string[] }) => Promise<SaveFeedbackResult>;
  // Progreso guardado en Firestore (se usa si este celular no tiene uno propio)
  savedProgress?: string[];
  // Cada cambio de ejercicios tildados (lo guarda AthleteView para la racha)
  onProgressChange?: (completedExerciseIds: string[]) => void;
  // Sesiones sin ejercicios: se marcan como hechas a mano
  isSessionDone?: boolean;
  onToggleSessionDone?: () => void;
}

// ── Helpers puros (fuera del componente: no se recrean en cada render) ──────

const getYouTubeEmbedUrl = (url?: string) => {
  if (!url || url.trim() === "") return null;
  const match = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([^&\n?#]+)/);
  return match ? `https://www.youtube-nocookie.com/embed/${match[1]}?autoplay=1&rel=0&modestbranding=1` : null;
};

const formatWeight = (weight?: string) => {
  if (!weight || weight.trim() === "") return "";
  const w = weight.trim();
  if (w.toLowerCase().includes("kg") || w.toLowerCase().includes("%") || w.toLowerCase().includes("lb") || w.toLowerCase().includes("seg")) return w;
  return `${w} kg`;
};

// Paleta de grupos sobre fondo oscuro (antes eran tintes pastel pensados para
// un modal claro: bg-blue-50/40, etc. — no se leían sobre ink/mist).
const GROUP_COLORS = [
  { bg: "bg-blue-500/10 border-blue-500/30", badge: "bg-blue-500 text-white" },
  { bg: "bg-emerald-500/10 border-emerald-500/30", badge: "bg-emerald-500 text-white" },
  { bg: "bg-purple-500/10 border-purple-500/30", badge: "bg-purple-500 text-white" },
  { bg: "bg-amber-500/10 border-amber-500/30", badge: "bg-amber-500 text-white" },
  { bg: "bg-rose-500/10 border-rose-500/30", badge: "bg-rose-500 text-white" },
  { bg: "bg-cyan-500/10 border-cyan-500/30", badge: "bg-cyan-500 text-white" },
];

const getAthleteBlockColor = (groupId?: string) => {
  if (!groupId || groupId.trim() === "") return { bg: "bg-[var(--ink-800)] border-[var(--line-800)]", badge: "" };
  let hash = 0;
  for (let i = 0; i < groupId.length; i++) hash += groupId.toUpperCase().charCodeAt(i);
  return GROUP_COLORS[hash % GROUP_COLORS.length];
};

// Selector estándar de elementos enfocables, para el focus trap
const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// ── Subcomponente memoizado: cada ejercicio solo re-renderiza si cambian SUS props ──

interface ExerciseCardProps {
  ex: Exercise;
  isCompleted: boolean;
  isVideoOpen: boolean;
  onToggleComplete: (id: string) => void;
  onToggleVideo: (id: string) => void;
}

const ExerciseCard = memo(function ExerciseCard({
  ex,
  isCompleted,
  isVideoOpen,
  onToggleComplete,
  onToggleVideo,
}: ExerciseCardProps) {
  const [videoLoaded, setVideoLoaded] = useState(false);
  const { bg: athleteColor, badge: badgeColor } = getAthleteBlockColor(ex.groupId);
  const embedUrl = useMemo(() => getYouTubeEmbedUrl(ex.videoUrl), [ex.videoUrl]);
  const setLabelList = useMemo(() => setLabels(ex.setsDetail ?? []), [ex.setsDetail]);
  // Detalle serie a serie: la fila muestra el resumen y las series se despliegan a pedido
  const [isSetsOpen, setIsSetsOpen] = useState(false);
  const setsDetail = ex.setsDetail ?? [];
  const approxSets = setsDetail.filter((s) => s.type === 'aproximacion');
  const effectiveSets = setsDetail.filter((s) => s.type === 'efectiva');
  // En la fila, "series" son las efectivas (las de aproximación se ven al desplegar)
  const mainSets = setsDetail.length > 0 ? String(effectiveSets.length || setsDetail.length) : ex.sets;

  // Si se cierra el video, reseteamos el flag de "cargado" para la próxima vez que se abra
  useEffect(() => {
    if (!isVideoOpen) setVideoLoaded(false);
  }, [isVideoOpen]);

  return (
    <div
      className={`flex flex-col border rounded-xl overflow-hidden transition-all duration-300 shadow-sm ${athleteColor} ${
        isCompleted ? 'ring-1 ring-[var(--pulse-500)] opacity-70 bg-[var(--pulse-500)]/5' : 'hover:shadow-md hover:border-[var(--mist-500)]/40'
      }`}
    >
      <div className="p-2.5 sm:p-3 flex items-center justify-between relative gap-2">
        {ex.groupId && ex.groupId.trim() !== "" && <div className={`absolute left-0 top-0 bottom-0 w-1 ${badgeColor}`}></div>}

        <div className="flex items-center flex-wrap gap-x-2 gap-y-1 flex-1 pl-2">
          {ex.groupId && ex.groupId.trim() !== "" && (
            <span className={`text-[10px] font-black px-1.5 py-0.5 rounded uppercase tracking-wider shrink-0 ${badgeColor}`}>{ex.groupId}</span>
          )}

          <div className={`text-sm sm:text-base leading-snug transition-colors ${isCompleted ? 'text-[var(--mist-500)] line-through decoration-[var(--mist-500)]/50' : 'text-[var(--mist-100)]'}`}>
            <span className="font-bold">{ex.name}</span>
            <span className="mx-1.5 text-[var(--mist-500)] font-light">/</span>
            <span className="font-semibold text-[var(--mist-300)]">{mainSets ? `${mainSets} x ${ex.reps}` : ex.reps}</span>
            {ex.weight && ex.weight.trim() !== "" && (
              <>
                <span className="mx-1.5 text-[var(--mist-500)] font-light">/</span>
                <span className="font-bold text-[var(--signal-500)]">{formatWeight(ex.weight)}</span>
              </>
            )}
          </div>

          {setsDetail.length > 0 && (
            <button
              type="button"
              onClick={() => setIsSetsOpen((v) => !v)}
              aria-expanded={isSetsOpen}
              aria-label={`${isSetsOpen ? 'Ocultar' : 'Ver'} las series de ${ex.name}`}
              className={`flex items-center gap-1 text-[10px] sm:text-xs font-bold px-2 py-1 rounded-md border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-500)] ${
                isSetsOpen ? 'bg-[var(--signal-500)]/15 border-[var(--signal-500)]/40 text-[var(--signal-500)]' : 'bg-[var(--ink-900)] border-[var(--line-800)] text-[var(--mist-300)] hover:text-[var(--mist-100)]'
              }`}
            >
              <ChevronDown size={14} className={`transition-transform ${isSetsOpen ? 'rotate-180' : ''}`} />
              {approxSets.length > 0 ? `${approxSets.length} aprox · ` : ''}{effectiveSets.length} efectiva{effectiveSets.length === 1 ? '' : 's'}
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {embedUrl && (
            <button
              onClick={() => onToggleVideo(ex.id)}
              aria-expanded={isVideoOpen}
              aria-label={isVideoOpen ? `Cerrar video de ${ex.name}` : `Ver video de ${ex.name}`}
              className={`p-2 rounded-lg transition-colors flex items-center gap-1 text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-500)] ${
                isVideoOpen ? 'bg-red-500/10 text-red-400' : 'bg-[var(--ink-800)] text-[var(--mist-300)] hover:bg-[var(--line-800)]'
              }`}
            >
              <PlayCircle size={18} className={isVideoOpen ? "text-red-400" : "text-[var(--signal-500)]"} />
              <span className="hidden sm:inline">{isVideoOpen ? "Cerrar" : "Video"}</span>
            </button>
          )}

          <button
            onClick={() => onToggleComplete(ex.id)}
            aria-pressed={isCompleted}
            aria-label={isCompleted ? `Marcar ${ex.name} como pendiente` : `Marcar ${ex.name} como completado`}
            className={`w-8 h-8 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center transition-all duration-300 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-500)] ${
              isCompleted
                ? 'bg-[var(--pulse-500)] text-white shadow-md shadow-[var(--pulse-500)]/40 border-transparent'
                : 'bg-[var(--ink-900)] border-2 border-[var(--line-800)] text-[var(--mist-500)] hover:border-[var(--signal-500)] hover:text-[var(--signal-500)]'
            }`}
          >
            <Check size={20} strokeWidth={isCompleted ? 3 : 2} />
          </button>
        </div>
      </div>

      {/* Detalle serie a serie (solo si el coach lo cargó), separado en aproximación y efectivas */}
      {isSetsOpen && setsDetail.length > 0 && (
        <div className={`mx-3 mb-3 ml-5 space-y-3 border-t border-[var(--line-800)] pt-3 animate-in slide-in-from-top-2 duration-200 ${isCompleted ? 'opacity-60' : ''}`}>
          {[
            { title: 'Series de aproximación', sets: approxSets, isApprox: true },
            { title: 'Series efectivas', sets: effectiveSets, isApprox: false },
          ].filter((group) => group.sets.length > 0).map((group) => (
            <div key={group.title}>
              <p className={`text-[10px] font-black uppercase tracking-widest mb-1.5 ${group.isApprox ? 'text-[var(--mist-500)]' : 'text-[var(--signal-500)]'}`}>
                {group.title}
              </p>
              <ol className="space-y-1" aria-label={`${group.title} de ${ex.name}`}>
                {group.sets.map((set) => {
                  const rest = formatRest(set.restSeconds);
                  return (
                    <li key={set.id} className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm">
                      <span className={`w-16 shrink-0 text-[10px] sm:text-xs font-black uppercase tracking-wide ${group.isApprox ? 'text-[var(--mist-500)]' : 'text-[var(--signal-500)]'}`}>
                        {setLabelList[setsDetail.indexOf(set)]}
                      </span>
                      <span className={`font-bold ${group.isApprox ? 'text-[var(--mist-300)]' : 'text-[var(--mist-100)]'}`}>
                        {set.reps || '-'} reps{set.weight.trim() ? <> × {formatWeight(set.weight)}</> : null}
                      </span>
                      {rest && (
                        <span className="ml-auto flex items-center gap-1 text-[var(--mist-500)] font-medium">
                          <Timer size={12} /> {rest}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ol>
            </div>
          ))}
        </div>
      )}

      {isVideoOpen && embedUrl && (
        <div className="w-full bg-black aspect-video relative animate-in slide-in-from-top-2 duration-300">
          {!videoLoaded && (
            <div className="absolute inset-0 flex items-center justify-center bg-[var(--ink-950)]">
              <Loader2 size={28} className="text-white/60 animate-spin" />
            </div>
          )}
          <iframe
            src={embedUrl}
            title={`Video demostrativo: ${ex.name}`}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            onLoad={() => setVideoLoaded(true)}
          />
        </div>
      )}
    </div>
  );
});

// ── Componente principal ─────────────────────────────────────────────────────

export default function DailyRoutineModal({
  block, onClose, feedback, onSaveFeedback, savedProgress, onProgressChange, isSessionDone, onToggleSessionDone,
}: Props) {
  // "routine": la rutina del día · "feedback": el formulario para el coach
  const [view, setView] = useState<'routine' | 'feedback'>('routine');
  const [toast, setToast] = useState<ToastState | null>(null);
  // Referencia estable: si cambiara en cada render, el temporizador del Toast se reiniciaría sin parar
  const dismissToast = useCallback(() => setToast(null), []);
  const progressKey = `routine-progress-${block.id}`;

  // Progreso persistido en localStorage: sobrevive a cerrar la pestaña o la app.
  // sessionStorage queda como respaldo para el progreso guardado antes del cambio.
  // Si este celular no tiene el progreso (ej. otro dispositivo), se toma el guardado en Firestore.
  const [completedExercises, setCompletedExercises] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(progressKey) ?? sessionStorage.getItem(progressKey);
      return saved ? JSON.parse(saved) : savedProgress ?? [];
    } catch {
      return savedProgress ?? [];
    }
  });

  // Avisa los cambios de progreso (para Firestore y la racha), sin reportar el valor inicial
  const onProgressChangeRef = useRef(onProgressChange);
  onProgressChangeRef.current = onProgressChange;
  const lastReported = useRef(JSON.stringify(completedExercises));
  useEffect(() => {
    const serialized = JSON.stringify(completedExercises);
    if (serialized === lastReported.current) return;
    lastReported.current = serialized;
    onProgressChangeRef.current?.(completedExercises);
  }, [completedExercises]);

  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [playingVideoId, setPlayingVideoId] = useState<string | null>(null);
  const [isClosing, setIsClosing] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(progressKey, JSON.stringify(completedExercises));
    } catch {
      // localStorage puede fallar en modo privado; no es crítico, seguimos sin persistir
    }
  }, [completedExercises, progressKey]);

  // Cierre animado: espera a que termine la transición antes de desmontar
  const requestClose = useCallback(() => {
    setIsClosing(true);
    window.setTimeout(onClose, 220);
  }, [onClose]);

  // BUGFIX (foco): `requestClose` se recrea en cada render porque depende de
  // `onClose`, que el padre suele pasar como arrow function inline (nueva
  // identidad por render). Como el useEffect de más abajo dependía de
  // [requestClose], el focus-trap se desmontaba y volvía a montar en cada
  // render del padre — devolviendo el foco al elemento anterior a mitad de
  // interacción (ej. mientras el atleta tildaba ejercicios). Guardamos la
  // versión más reciente en un ref y dejamos que el efecto de montaje se
  // ejecute una sola vez, sin depender de la identidad de la función.
  const requestCloseRef = useRef(requestClose);
  useEffect(() => {
    requestCloseRef.current = requestClose;
  }, [requestClose]);

  // Bloqueo de scroll del body + focus trap + Escape + devolución de foco al cerrar
  useEffect(() => {
    previouslyFocused.current = document.activeElement as HTMLElement;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusablesIn = () =>
      modalRef.current ? Array.from(modalRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)) : [];

    const firstFocusable = focusablesIn()[0];
    firstFocusable?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        requestCloseRef.current();
        return;
      }
      if (e.key !== 'Tab') return;

      const focusables = focusablesIn();
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      document.removeEventListener('keydown', handleKeyDown);
      previouslyFocused.current?.focus();
    };
    // Montaje único a propósito: ver comentario de requestCloseRef arriba.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleExercise = useCallback((id: string) => {
    setCompletedExercises(prev => (prev.includes(id) ? prev.filter(exId => exId !== id) : [...prev, id]));
  }, []);

  const toggleVideo = useCallback((id: string) => {
    setPlayingVideoId(prev => (prev === id ? null : id));
  }, []);

  const totalExercises = block.exercises?.length || 0;
  const completedCount = completedExercises.length;
  const progressPercentage = totalExercises === 0 ? 0 : Math.round((completedCount / totalExercises) * 100);

  // html2pdf.js pesa ~350kb: lo cargamos solo cuando el usuario realmente pide el PDF,
  // en vez de sumarlo al bundle inicial del modal.
  const handleDownloadPDF = async () => {
    const element = printRef.current;
    if (!element) return;
    setIsGeneratingPdf(true);
    try {
      const { default: html2pdf } = await import('html2pdf.js');
      const opt = {
        margin: 15,
        filename: `Entrenamiento_${block.date}.pdf`,
        image: { type: 'jpeg' as const, quality: 0.98 },
        html2canvas: { scale: 2 },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' as const },
      };
      await html2pdf().set(opt).from(element).save();
    } catch (error) {
      console.error(error);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <div
      className={`fixed inset-0 bg-[var(--ink-950)]/80 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4 z-[100] transition-opacity duration-200 ${
        isClosing ? 'opacity-0' : 'opacity-100 animate-in fade-in duration-300'
      }`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) requestClose();
      }}
    >
      {/* OCULTO: Contenedor para exportar a PDF. A propósito queda blanco/negro
          (no sigue el tema ink/mist/signal): es lo que se imprime, y un PDF de
          entrenamiento se lee mejor y ahorra tinta en blanco y negro clásico. */}
      <div className="hidden">
        <div ref={printRef} className="bg-white text-black p-8" style={{ width: '210mm', minHeight: '297mm' }}>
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
              {block.exercises?.map((ex: any) => (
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

      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="routine-modal-title"
        className={`bg-[var(--ink-950)] w-full max-w-3xl sm:rounded-3xl rounded-t-3xl shadow-2xl flex flex-col h-[95vh] sm:h-auto sm:max-h-[90vh] border border-[var(--line-800)] transition-all duration-200 ${
          isClosing
            ? 'opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95'
            : 'opacity-100 animate-in slide-in-from-bottom-full sm:slide-in-from-bottom-8 duration-300'
        }`}
      >
        {/* HEADER MODAL */}
        <div className="shrink-0 bg-gradient-to-r from-[var(--ink-900)] to-[var(--ink-850)] p-5 sm:p-6 flex justify-between items-start text-white relative overflow-hidden sm:rounded-t-3xl rounded-t-3xl border-b border-[var(--line-800)]">
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-[var(--signal-500)] opacity-10 rounded-full blur-2xl"></div>
          <div className="relative z-10 w-full">
            <div className="flex justify-between items-center w-full mb-3">
              <div className="flex items-center gap-2 px-3 py-1 bg-white/10 backdrop-blur-md rounded-full text-xs font-bold uppercase tracking-wider">
                <Flame size={14} className="text-[var(--signal-500)]" />
                {block.volume}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleDownloadPDF}
                  disabled={isGeneratingPdf}
                  aria-label={isGeneratingPdf ? "Generando PDF, por favor espera" : "Descargar rutina en PDF"}
                  className="bg-[var(--signal-500)] hover:bg-[var(--signal-600)] disabled:opacity-70 disabled:cursor-wait p-1.5 sm:px-3 sm:py-1.5 rounded-full sm:rounded-lg transition-colors flex items-center gap-2 text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-500)]/60"
                >
                  {isGeneratingPdf ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />}
                  <span className="hidden sm:inline">{isGeneratingPdf ? "Armando..." : "Descargar PDF"}</span>
                </button>
                <button
                  onClick={requestClose}
                  aria-label="Cerrar rutina"
                  className="bg-white/10 hover:bg-white/20 p-1.5 rounded-full transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                >
                  <X size={20} />
                </button>
              </div>
            </div>
            <h2 id="routine-modal-title" className="font-display text-2xl sm:text-3xl font-bold tracking-tight">{block.sessionType}</h2>
          </div>
        </div>

        {view === 'feedback' ? (
          <SessionFeedbackForm
            block={block}
            existing={feedback}
            onSave={(input) => onSaveFeedback({ ...input, completedExerciseIds: completedExercises })}
            onDone={(result) => {
              setView('routine');
              setToast({
                type: 'success',
                message: result === 'queued' ? 'Guardado. Se envía a tu coach cuando vuelva la conexión.' : 'Feedback enviado a tu coach.',
              });
            }}
            onBack={() => setView('routine')}
          />
        ) : (
        <>
        {/* CUERPO MODAL */}
        <div className="p-3 sm:p-6 overflow-y-auto flex-1 space-y-4 custom-scrollbar overscroll-contain">
          {/* BARRA DE PROGRESO */}
          {totalExercises > 0 && (
            <div className="bg-[var(--ink-900)] p-3 sm:p-4 rounded-2xl shadow-sm border border-[var(--line-800)]" role="status" aria-live="polite">
              <div className="flex justify-between items-end mb-2">
                <span className="text-sm font-bold text-[var(--mist-100)] flex items-center gap-1.5">
                  <Trophy size={16} className={progressPercentage === 100 ? "text-amber-400" : "text-[var(--mist-500)]"} /> Progreso
                </span>
                <span className="text-xs font-black text-[var(--signal-500)]">{completedCount} / {totalExercises}</span>
              </div>
              <div className="h-2 w-full bg-[var(--ink-800)] rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ease-out rounded-full ${progressPercentage === 100 ? 'bg-[var(--pulse-500)]' : 'bg-[var(--signal-500)]'}`}
                  style={{ width: `${progressPercentage}%` }}
                />
              </div>
            </div>
          )}

          {/* LISTA DE EJERCICIOS */}
          {(!block.exercises || block.exercises.length === 0) ? (
            <div className="text-center p-8 bg-[var(--ink-900)] rounded-2xl border-2 border-dashed border-[var(--line-800)]">
              <Dumbbell className="mx-auto text-[var(--mist-500)] mb-3" size={32} />
              <p className="text-[var(--mist-500)] font-medium">No hay ejercicios cargados para hoy.</p>
              {onToggleSessionDone && (
                <button
                  type="button"
                  onClick={onToggleSessionDone}
                  aria-pressed={!!isSessionDone}
                  className={`mt-5 inline-flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-sm transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-500)] ${
                    isSessionDone
                      ? 'bg-[var(--pulse-500)] text-[var(--ink-950)]'
                      : 'bg-[var(--signal-500)]/15 border border-[var(--signal-500)]/40 text-[var(--signal-500)] hover:bg-[var(--signal-500)]/25'
                  }`}
                >
                  <Check size={18} strokeWidth={3} />
                  {isSessionDone ? 'Sesión hecha (tocá para deshacer)' : 'Marcar sesión como hecha'}
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3 pb-4">
              {block.exercises.map((ex: any) => (
                <ExerciseCard
                  key={ex.id}
                  ex={ex}
                  isCompleted={completedExercises.includes(ex.id)}
                  isVideoOpen={playingVideoId === ex.id}
                  onToggleComplete={toggleExercise}
                  onToggleVideo={toggleVideo}
                />
              ))}
            </div>
          )}

          {/* NOTAS DE LA SESIÓN */}
          {block.notesHtml && block.notesHtml !== "<p><br></p>" && (
            <div className="bg-amber-500/10 border border-amber-500/30 p-4 rounded-xl mt-4">
              <h4 className="text-amber-400 font-bold text-xs uppercase tracking-wider mb-2 flex items-center gap-1">📝 Notas de Sesión</h4>
              <div className="prose prose-sm prose-invert text-[var(--mist-100)] max-w-none leading-snug" dangerouslySetInnerHTML={{ __html: block.notesHtml }} />
            </div>
          )}
        </div>

        {/* FOOTER MODAL */}
        <div className="shrink-0 p-3 sm:p-4 bg-[var(--ink-900)] border-t border-[var(--line-800)] flex flex-col gap-2 pb-6 sm:pb-4">
          <button
            onClick={() => setView('feedback')}
            className="w-full font-bold py-3 px-6 rounded-xl transition-all active:scale-95 flex items-center justify-center gap-2 bg-[var(--ink-800)] hover:bg-[var(--line-800)] text-[var(--mist-100)] border border-[var(--line-800)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-500)]"
          >
            <MessageSquare size={18} className="text-[var(--signal-500)]" />
            {feedback ? 'Editar tu feedback para el coach' : 'Contale a tu coach cómo te fue'}
          </button>
          <button
            onClick={requestClose}
            className={`w-full font-black py-3.5 px-6 rounded-xl transition-all shadow-lg active:scale-95 flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ink-900)] ${
              progressPercentage === 100
                ? 'bg-[var(--pulse-500)] hover:brightness-95 text-white shadow-[var(--pulse-500)]/30 focus-visible:ring-[var(--pulse-500)]'
                : 'bg-[var(--signal-500)] hover:bg-[var(--signal-600)] text-white shadow-[var(--signal-500)]/20 focus-visible:ring-[var(--signal-500)]'
            }`}
          >
            {progressPercentage === 100 ? <><Check size={20} strokeWidth={3} /> ¡Sesión Completada!</> : 'Cerrar Sesión'}
          </button>
        </div>
        </>
        )}
      </div>

      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  );
}