import { memo, useEffect, useMemo, useState } from "react";
import { Check, ChevronDown, Loader2, PlayCircle, Timer } from "lucide-react";
import type { Exercise } from "../../../types/models";
import { formatRest, setLabels } from "../../shared/exercise/exerciseSets";

// ── Helpers puros (fuera del componente: no se recrean en cada render) ──────

const getYouTubeEmbedUrl = (url?: string) => {
  if (!url || url.trim() === "") return null;
  const match = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([^&\n?#]+)/);
  return match ? `https://www.youtube-nocookie.com/embed/${match[1]}?autoplay=1&rel=0&modestbranding=1` : null;
};

export const formatWeight = (weight?: string) => {
  if (!weight || weight.trim() === "") return "";
  const w = weight.trim();
  if (w.toLowerCase().includes("kg") || w.toLowerCase().includes("%") || w.toLowerCase().includes("lb") || w.toLowerCase().includes("seg")) return w;
  return `${w} kg`;
};

// Paleta de grupos sobre fondo oscuro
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

interface ExerciseCardProps {
  ex: Exercise;
  isCompleted: boolean;
  isVideoOpen: boolean;
  isSetsOpen: boolean;
  // Ids de todas las series tildadas de la rutina (misma referencia para todas las tarjetas)
  completedSetIds: string[];
  onToggleComplete: (id: string) => void;
  onToggleVideo: (id: string) => void;
  onToggleSetsOpen: (id: string) => void;
  onToggleSet: (exerciseId: string, setId: string) => void;
}

// Tarjeta de un ejercicio de la rutina del atleta. Memoizada: solo re-renderiza si cambian SUS props.
const ExerciseCard = memo(function ExerciseCard({
  ex, isCompleted, isVideoOpen, isSetsOpen, completedSetIds, onToggleComplete, onToggleVideo, onToggleSetsOpen, onToggleSet,
}: ExerciseCardProps) {
  const [videoLoaded, setVideoLoaded] = useState(false);
  const { bg: athleteColor, badge: badgeColor } = getAthleteBlockColor(ex.groupId);
  const embedUrl = useMemo(() => getYouTubeEmbedUrl(ex.videoUrl), [ex.videoUrl]);
  const setLabelList = useMemo(() => setLabels(ex.setsDetail ?? []), [ex.setsDetail]);
  const setsDetail = ex.setsDetail ?? [];
  const approxSets = setsDetail.filter((s) => s.type === "aproximacion");
  const effectiveSets = setsDetail.filter((s) => s.type === "efectiva");
  const doneCount = setsDetail.filter((s) => completedSetIds.includes(s.id)).length;
  // En la fila, "series" son las efectivas (las de aproximación se ven al desplegar)
  const mainSets = setsDetail.length > 0 ? String(effectiveSets.length || setsDetail.length) : ex.sets;

  // Si se cierra el video, reseteamos el flag de "cargado" para la próxima vez que se abra
  useEffect(() => {
    if (!isVideoOpen) setVideoLoaded(false);
  }, [isVideoOpen]);

  return (
    <div
      className={`flex flex-col border rounded-xl overflow-hidden transition-all duration-300 shadow-sm ${athleteColor} ${
        isCompleted ? "ring-1 ring-[var(--pulse-500)] opacity-70 bg-[var(--pulse-500)]/5" : "hover:shadow-md hover:border-[var(--mist-500)]/40"
      }`}
    >
      <div className="p-2.5 sm:p-3 flex items-center justify-between relative gap-2">
        {ex.groupId && ex.groupId.trim() !== "" && <div className={`absolute left-0 top-0 bottom-0 w-1 ${badgeColor}`}></div>}

        <div className="flex items-center flex-wrap gap-x-2 gap-y-1 flex-1 pl-2">
          {ex.groupId && ex.groupId.trim() !== "" && (
            <span className={`text-[10px] font-black px-1.5 py-0.5 rounded uppercase tracking-wider shrink-0 ${badgeColor}`}>{ex.groupId}</span>
          )}

          <div className={`text-sm sm:text-base leading-snug transition-colors ${isCompleted ? "text-[var(--mist-500)] line-through decoration-[var(--mist-500)]/50" : "text-[var(--mist-100)]"}`}>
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
              onClick={() => onToggleSetsOpen(ex.id)}
              aria-expanded={isSetsOpen}
              aria-label={`${isSetsOpen ? "Ocultar" : "Ver"} las series de ${ex.name}`}
              className={`flex items-center gap-1 text-[10px] sm:text-xs font-bold px-2 py-1 rounded-md border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-500)] ${
                isSetsOpen ? "bg-[var(--signal-500)]/15 border-[var(--signal-500)]/40 text-[var(--signal-500)]" : "bg-[var(--ink-900)] border-[var(--line-800)] text-[var(--mist-300)] hover:text-[var(--mist-100)]"
              }`}
            >
              <ChevronDown size={14} className={`transition-transform ${isSetsOpen ? "rotate-180" : ""}`} />
              {doneCount > 0
                ? `${doneCount}/${setsDetail.length} series`
                : <>{approxSets.length > 0 ? `${approxSets.length} aprox · ` : ""}{effectiveSets.length} efectiva{effectiveSets.length === 1 ? "" : "s"}</>}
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
                isVideoOpen ? "bg-red-500/10 text-red-400" : "bg-[var(--ink-800)] text-[var(--mist-300)] hover:bg-[var(--line-800)]"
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
                ? "bg-[var(--pulse-500)] text-white shadow-md shadow-[var(--pulse-500)]/40 border-transparent"
                : "bg-[var(--ink-900)] border-2 border-[var(--line-800)] text-[var(--mist-500)] hover:border-[var(--signal-500)] hover:text-[var(--signal-500)]"
            }`}
          >
            <Check size={20} strokeWidth={isCompleted ? 3 : 2} />
          </button>
        </div>
      </div>

      {/* Detalle serie a serie, separado en aproximación y efectivas, con tilde por serie */}
      {isSetsOpen && setsDetail.length > 0 && (
        <div className="mx-3 mb-3 ml-5 space-y-3 border-t border-[var(--line-800)] pt-3 animate-in slide-in-from-top-2 duration-200">
          {[
            { title: "Series de aproximación", sets: approxSets, isApprox: true },
            { title: "Series efectivas", sets: effectiveSets, isApprox: false },
          ].filter((group) => group.sets.length > 0).map((group) => (
            <div key={group.title}>
              <p className={`text-[10px] font-black uppercase tracking-widest mb-1.5 ${group.isApprox ? "text-[var(--mist-500)]" : "text-[var(--signal-500)]"}`}>
                {group.title}
              </p>
              <ol className="space-y-1.5" aria-label={`${group.title} de ${ex.name}`}>
                {group.sets.map((set) => {
                  const rest = formatRest(set.restSeconds);
                  const isDone = completedSetIds.includes(set.id);
                  const label = setLabelList[setsDetail.indexOf(set)];
                  return (
                    <li key={set.id} className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm">
                      <button
                        type="button"
                        onClick={() => onToggleSet(ex.id, set.id)}
                        aria-pressed={isDone}
                        aria-label={`${label} de ${ex.name}: ${isDone ? "hecha, tocá para desmarcar" : "marcar como hecha"}`}
                        className={`w-9 h-9 shrink-0 rounded-lg flex items-center justify-center transition-all active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-500)] ${
                          isDone
                            ? "bg-[var(--pulse-500)] text-white"
                            : "bg-[var(--ink-900)] border-2 border-[var(--line-800)] text-[var(--mist-500)] hover:border-[var(--signal-500)]"
                        }`}
                      >
                        <Check size={18} strokeWidth={isDone ? 3 : 2} />
                      </button>
                      <span className={`w-16 shrink-0 text-[10px] sm:text-xs font-black uppercase tracking-wide ${group.isApprox ? "text-[var(--mist-500)]" : "text-[var(--signal-500)]"}`}>
                        {label}
                      </span>
                      <span className={`font-bold ${isDone ? "text-[var(--mist-500)] line-through" : group.isApprox ? "text-[var(--mist-300)]" : "text-[var(--mist-100)]"}`}>
                        {set.reps || "-"} reps{set.weight.trim() ? <> × {formatWeight(set.weight)}</> : null}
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

export default ExerciseCard;
