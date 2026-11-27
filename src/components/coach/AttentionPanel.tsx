import { useState, type ReactNode } from "react";
import { AlertTriangle, CalendarX, ChevronDown, MessageSquare, Scale, TrendingUp } from "lucide-react";
import { athleteFullName } from "../../types/models";
import { HEAVY_MIN } from "../../utils/attention";
import type { AttentionItem } from "../../hooks/useAttentionBoard";

type Tab = "planificacion" | "rendimiento";

interface Props {
  items: AttentionItem[];
  onOpen: (athleteId: string, tab: Tab) => void;
}

const STORAGE_KEY = "sp_attention_open";

function Chip({ icon, label, tone, onClick }: { icon: ReactNode; label: string; tone: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors hover:brightness-125 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-500)] ${tone}`}
    >
      {icon} {label}
    </button>
  );
}

// "Requiere atención": atletas con algo para revisar, cada aviso lleva a la pestaña que corresponde
export default function AttentionPanel({ items, onOpen }: Props) {
  const [isOpen, setIsOpen] = useState(() => {
    try { return localStorage.getItem(STORAGE_KEY) !== "0"; } catch { return true; }
  });
  if (items.length === 0) return null;

  const toggle = () => setIsOpen((open) => {
    try { localStorage.setItem(STORAGE_KEY, open ? "0" : "1"); } catch { /* sin persistencia */ }
    return !open;
  });

  return (
    <section className="bg-[var(--ink-900)] border border-amber-500/30 rounded-3xl overflow-hidden animate-in fade-in duration-300">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={isOpen}
        aria-controls="attention-list"
        className="w-full flex items-center justify-between gap-3 p-4 sm:p-5 text-left hover:bg-[var(--ink-800)]/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--signal-500)]"
      >
        <span className="flex items-center gap-2 font-display text-lg font-bold uppercase tracking-wide text-[var(--mist-100)]">
          <AlertTriangle size={20} className="text-amber-400" /> Requiere atención
          <span className="ml-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 text-sm font-sans">{items.length}</span>
        </span>
        <ChevronDown size={20} className={`text-[var(--mist-500)] transition-transform ${isOpen ? "rotate-180" : ""}`} />
      </button>

      {isOpen && (
        <ul id="attention-list" className="divide-y divide-[var(--line-800)] border-t border-[var(--line-800)]">
          {items.map(({ athlete, attention: a }) => {
            const name = athleteFullName(athlete) || athlete.name || "Atleta";
            return (
              <li key={athlete.id} className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                <button
                  type="button"
                  onClick={() => onOpen(athlete.id, "planificacion")}
                  className="font-bold text-[var(--mist-100)] text-left hover:text-[var(--signal-500)] sm:w-48 shrink-0 truncate rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-500)]"
                >
                  {name}
                </button>
                <div className="flex flex-wrap gap-2">
                  {a.unseenFeedback > 0 && (
                    <Chip
                      icon={<MessageSquare size={14} />}
                      label={`${a.unseenFeedback} feedback sin ver`}
                      tone="bg-[var(--signal-500)]/10 border-[var(--signal-500)]/30 text-[var(--signal-500)]"
                      onClick={() => onOpen(athlete.id, "planificacion")}
                    />
                  )}
                  {a.newWeights > 0 && (
                    <Chip
                      icon={<Scale size={14} />}
                      label={a.newWeights === 1 ? "Peso nuevo" : `${a.newWeights} pesos nuevos`}
                      tone="bg-amber-500/10 border-amber-500/30 text-amber-300"
                      onClick={() => onOpen(athlete.id, "rendimiento")}
                    />
                  )}
                  {a.heavy >= HEAVY_MIN && (
                    <Chip
                      icon={<TrendingUp size={14} />}
                      label={`Pesado ×${a.heavy}`}
                      tone="bg-red-500/10 border-red-500/30 text-red-300"
                      onClick={() => onOpen(athlete.id, "rendimiento")}
                    />
                  )}
                  {a.nextWeekEmpty && (
                    <Chip
                      icon={<CalendarX size={14} />}
                      label="Sin sesiones la semana próxima"
                      tone="bg-[var(--ink-800)] border-[var(--line-800)] text-[var(--mist-300)]"
                      onClick={() => onOpen(athlete.id, "planificacion")}
                    />
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
