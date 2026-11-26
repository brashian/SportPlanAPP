import type { Athlete } from "../../types/models";
import { useAthleteTests } from "../../hooks/useAthleteTests";
import TestsSummary from "../shared/athlete/tests/TestsSummary";

interface Props {
  athlete: Athlete;
}

// "Mis testeos": los testeos que carga el coach, en solo lectura
export default function AthleteTestsView({ athlete }: Props) {
  const { tests, isLoading, loadError } = useAthleteTests(athlete.id);
  return (
    <div className="max-w-3xl mx-auto p-4 sm:p-6 space-y-6 pb-24 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-500">
      <header className="pt-4">
        <p className="text-[var(--signal-500)] font-bold tracking-widest uppercase text-xs sm:text-sm">Mis testeos</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--mist-100)] tracking-tight">Dónde estás parado</h1>
        <p className="text-sm text-[var(--mist-500)] mt-1">Tus máximos de fuerza y saltos, con la evolución entre testeos.</p>
      </header>
      <TestsSummary tests={tests} isLoading={isLoading} loadError={loadError} />
    </div>
  );
}
