import type { ReactNode } from "react";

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

// Pestañas de la ficha del atleta (la activa vive en la URL: ?tab=...)
export default function AthleteTabs<T extends string>({ tabs, active, onChange }: Props<T>) {
  return (
    <div role="tablist" aria-label="Secciones del atleta" className="flex gap-1 p-1 bg-[var(--ink-900)] border border-[var(--line-800)] rounded-2xl overflow-x-auto">
      {tabs.map((tab) => {
        const isActive = tab.id === active;
        return (
          <button
            key={tab.id}
            role="tab"
            id={`athlete-tab-${tab.id}`}
            aria-selected={isActive}
            aria-controls={`athlete-panel-${tab.id}`}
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
