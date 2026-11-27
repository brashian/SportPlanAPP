import { useRef, type KeyboardEvent, type ReactNode } from "react";
import { rovingIndex } from "../../../utils/rovingFocus";

export interface AthleteTab<T extends string> {
  id: T;
  label: string;
  icon: ReactNode;
}

interface Props<T extends string> {
  tabs: AthleteTab<T>[];
  active: T;
  onChange: (id: T) => void;
}

// Pestañas de la ficha del atleta (la activa vive en la URL: ?tab=...).
// Teclado (patrón ARIA): solo la activa entra en el orden de Tab; ← → Inicio Fin cambian de pestaña.
export default function AthleteTabs<T extends string>({ tabs, active, onChange }: Props<T>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowUp" || e.key === "ArrowDown") return; // pestañas horizontales
    const next = rovingIndex(e.key, tabs.findIndex((t) => t.id === active), tabs.length);
    if (next === null) return;
    e.preventDefault();
    onChange(tabs[next].id);
    refs.current[next]?.focus();
  };

  return (
    <div role="tablist" aria-label="Secciones del atleta" onKeyDown={handleKeyDown} className="flex gap-1 p-1 bg-[var(--ink-900)] border border-[var(--line-800)] rounded-2xl overflow-x-auto">
      {tabs.map((tab, i) => {
        const isActive = tab.id === active;
        return (
          <button
            key={tab.id}
            ref={(el) => { refs.current[i] = el; }}
            role="tab"
            id={`athlete-tab-${tab.id}`}
            aria-selected={isActive}
            aria-controls={`athlete-panel-${tab.id}`}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onChange(tab.id)}
            className={`flex-1 min-w-max flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-display font-bold uppercase tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-500)] ${
              isActive ? "bg-[var(--signal-500)] text-[var(--ink-950)]" : "text-[var(--mist-300)] hover:bg-[var(--ink-800)]"
            }`}
          >
            {tab.icon} {tab.label}
          </button>
        );
      })}
    </div>
  );
}
