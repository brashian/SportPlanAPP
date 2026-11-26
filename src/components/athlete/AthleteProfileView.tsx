import { Info } from "lucide-react";
import { athleteFullName, type Athlete } from "../../types/models";
import AthleteProfileCard from "../shared/athlete/AthleteProfileCard";

interface Props {
  athlete: Athlete;
}

// "Mi perfil": la ficha que carga el coach, en solo lectura
export default function AthleteProfileView({ athlete }: Props) {
  const fullName = athleteFullName(athlete) || athlete.name || "Atleta";
  return (
    <div className="max-w-3xl mx-auto p-4 sm:p-6 space-y-6 pb-24 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-500">
      <header className="pt-4">
        <p className="text-[var(--signal-500)] font-bold tracking-widest uppercase text-xs sm:text-sm">Mi perfil</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--mist-100)] tracking-tight">{fullName}</h1>
      </header>
      <p className="flex items-start gap-2 text-sm text-[var(--mist-500)] bg-[var(--ink-900)] border border-[var(--line-800)] rounded-xl p-3">
        <Info size={16} className="shrink-0 mt-0.5 text-[var(--signal-500)]" />
        Tu coach mantiene estos datos. Si algo está mal, avisale para que lo corrija.
      </p>
      <AthleteProfileCard athlete={athlete} />
    </div>
  );
}
