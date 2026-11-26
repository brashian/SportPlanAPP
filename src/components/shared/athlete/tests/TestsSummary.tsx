import type { ReactNode } from "react";
import { ClipboardList, Dumbbell, Minus, MoveVertical, Pencil, Trash2, TrendingDown, TrendingUp } from "lucide-react";
import type { AthleteTest } from "../../../../types/models";
import { groupTests, type TestGroup } from "../../../../utils/athleteTests";
import { SkeletonCard } from "../../../ui/Skeleton";
import TestSparkline from "./TestSparkline";

interface Props {
  tests: AthleteTest[];
  isLoading: boolean;
  loadError?: boolean;
  // Sin estas acciones se muestra en solo lectura (vista del atleta)
  onEdit?: (test: AthleteTest) => void;
  onDelete?: (test: AthleteTest) => void;
}

const fmt = (n: number) => n.toLocaleString("es-AR", { maximumFractionDigits: 1 });
const toDmy = (iso: string) => iso.split("-").reverse().join("/");

// "3RM · 120 kg" · "42,5 cm"
function testResultText(test: AthleteTest): string {
  if (test.kind === "salto") return test.valueCm !== null ? `${fmt(test.valueCm)} cm` : "-";
  return `${test.reps ?? 1}RM · ${test.weightKg !== null ? `${fmt(test.weightKg)} kg` : "-"}`;
}

function DeltaChip({ group }: { group: TestGroup }) {
  if (group.delta === null || !group.previous) return <span className="text-xs text-[var(--mist-500)]">Primer testeo</span>;
  const unit = group.kind === "salto" ? "cm" : "kg";
  const since = `vs ${toDmy(group.previous.date)}`;
  if (group.delta === 0) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--mist-300)]">
        <Minus size={14} aria-hidden="true" /> Igual {since}
      </span>
    );
  }
  const up = group.delta > 0;
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-bold ${up ? "text-[var(--pulse-500)]" : "text-red-400"}`}>
      {up ? <TrendingUp size={14} aria-hidden="true" /> : <TrendingDown size={14} aria-hidden="true" />}
      {up ? "Mejoró" : "Bajó"} {up ? "+" : ""}{fmt(group.delta)} {unit} {since}
    </span>
  );
}

function GroupCard({ group }: { group: TestGroup }) {
  const { latest, best } = group;
  const test = latest.test;
  const isStrength = group.kind === "fuerza";
  const unit = isStrength ? "kg" : "cm";
  const estimated = isStrength && (test.reps ?? 1) > 1;

  return (
    <article className="bg-[var(--ink-900)] border border-[var(--line-800)] rounded-2xl p-4 flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h4 className="font-bold text-[var(--mist-100)] truncate">{group.exercise}</h4>
          <p className="text-xs text-[var(--mist-500)]">{toDmy(latest.date)}</p>
        </div>
        <TestSparkline points={group.points} unit={isStrength ? "kg (1RM est.)" : "cm"} />
      </div>
      <div>
        <p className="font-display text-3xl font-bold text-[var(--mist-100)] leading-none">
          {isStrength ? `${fmt(test.weightKg ?? 0)} kg` : `${fmt(test.valueCm ?? 0)} cm`}
          {isStrength && (
            <span className="ml-2 align-middle text-xs font-sans font-black px-2 py-0.5 rounded-md bg-[var(--ink-800)] text-[var(--mist-300)]">
              {test.reps ?? 1}RM
            </span>
          )}
        </p>
        {estimated && <p className="text-xs font-semibold text-[var(--mist-300)] mt-1.5">1RM estimado: {fmt(latest.score)} kg</p>}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--line-800)]">
        <DeltaChip group={group} />
        {group.points.length > 1 && best !== latest && (
          <span className="text-xs text-[var(--mist-500)]">Mejor: {fmt(best.score)} {unit}{isStrength ? " (1RM est.)" : ""}</span>
        )}
      </div>
    </article>
  );
}

function GroupSection({ title, icon, groups }: { title: string; icon: ReactNode; groups: TestGroup[] }) {
  if (groups.length === 0) return null;
  return (
    <section className="space-y-3">
      <h3 className="flex items-center gap-2 text-sm font-display font-bold uppercase tracking-wide text-[var(--mist-300)]">{icon} {title}</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
        {groups.map((g) => <GroupCard key={g.key} group={g} />)}
      </div>
    </section>
  );
}

// Resumen de testeos: último resultado por prueba con su evolución, y el registro completo
export default function TestsSummary({ tests, isLoading, loadError, onEdit, onDelete }: Props) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" aria-busy="true">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }
  if (loadError) {
    return (
      <p className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm font-medium">
        No se pudieron cargar los testeos. Revisá la conexión y recargá.
      </p>
    );
  }
  if (tests.length === 0) {
    return (
      <div className="p-10 text-center border-2 border-dashed border-[var(--line-800)] rounded-3xl bg-[var(--ink-900)]/50 flex flex-col items-center">
        <ClipboardList size={40} className="text-[var(--mist-500)] mb-3" />
        <p className="font-bold text-[var(--mist-100)]">Todavía no hay testeos.</p>
        <p className="text-sm text-[var(--mist-500)] mt-1">Acá aparecen los máximos de fuerza y los saltos con su evolución.</p>
      </div>
    );
  }

  const groups = groupTests(tests);
  const history = [...tests].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  const canEdit = !!onEdit && !!onDelete;

  return (
    <div className="space-y-8">
      <GroupSection title="Fuerza" icon={<Dumbbell size={16} className="text-[var(--signal-500)]" />} groups={groups.filter((g) => g.kind === "fuerza")} />
      <GroupSection title="Saltos" icon={<MoveVertical size={16} className="text-[var(--signal-500)]" />} groups={groups.filter((g) => g.kind === "salto")} />

      <section className="space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-display font-bold uppercase tracking-wide text-[var(--mist-300)]">
          <ClipboardList size={16} className="text-[var(--signal-500)]" /> Registro ({tests.length})
        </h3>
        <ul className="bg-[var(--ink-900)] border border-[var(--line-800)] rounded-2xl divide-y divide-[var(--line-800)]">
          {history.map((test) => (
            <li key={test.id} className="p-3 sm:p-4 flex items-start gap-3">
              <span className="shrink-0 w-[4.5rem] text-xs font-bold text-[var(--mist-500)] pt-0.5">{toDmy(test.date)}</span>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-[var(--mist-100)] break-words">
                  {test.exercise} <span className="text-[var(--mist-300)] font-semibold">· {testResultText(test)}</span>
                </p>
                {test.notes && <p className="text-sm text-[var(--mist-500)] mt-0.5 break-words">{test.notes}</p>}
              </div>
              {canEdit && (
                <div className="flex gap-1 shrink-0">
                  <button
                    onClick={() => onEdit!(test)}
                    aria-label={`Editar testeo de ${test.exercise} del ${toDmy(test.date)}`}
                    className="p-2 rounded-lg text-[var(--mist-300)] hover:bg-[var(--ink-800)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-500)]"
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    onClick={() => onDelete!(test)}
                    aria-label={`Borrar testeo de ${test.exercise} del ${toDmy(test.date)}`}
                    className="p-2 rounded-lg text-red-400 hover:bg-red-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
