import { useMemo, useState } from "react";
import { ChevronRight, Dumbbell, Search } from "lucide-react";
import { exerciseKey, statsInPeriod, type ExerciseHistory, type PeriodStats } from "../../../../utils/exerciseHistory";
import type { TestGroup } from "../../../../utils/athleteTests";
import Sparkline from "../../../shared/charts/Sparkline";

interface Props {
  histories: ExerciseHistory[];
  // Testeos de fuerza por nombre normalizado (para cruzar con el récord)
  testsByKey: Map<string, TestGroup>;
  // Período elegido: la lista muestra los ejercicios que tuvo en ese período
  periodStart: string | null;
  periodEnd: string;
  onOpen: (history: ExerciseHistory) => void;
}

type SortKey = "reciente" | "nombre" | "record";
interface Row {
  history: ExerciseHistory;
  stats: PeriodStats;
}

const VISIBLE = 8;

const fmt = (n: number) => n.toLocaleString("es-AR", { maximumFractionDigits: 1 });
const toDm = (iso: string) => iso.slice(8, 10) + "/" + iso.slice(5, 7);

const pointsOf = (h: ExerciseHistory) =>
  h.sessions.filter((s) => s.kg !== null).map((s, i) => ({ id: `${s.blockId}-${i}`, date: s.date, value: s.kg! }));

function TestLink({ history, test }: { history: ExerciseHistory; test?: TestGroup }) {
  if (!test) return null;
  const oneRm = test.latest.score;
  const pct = history.last ? Math.round((history.last.kg / oneRm) * 100) : null;
  return (
    <span className="text-xs text-[var(--mist-300)]">
      Testeo {fmt(oneRm)} kg{test.latest.test.reps && test.latest.test.reps > 1 ? " (1RM est.)" : ""}
      {pct !== null && <> · entrena al <strong className="text-[var(--mist-100)]">{pct} %</strong></>}
    </span>
  );
}

function Feels({ stats }: { stats: PeriodStats }) {
  const { Liviano, Justo, Pesado } = stats.feels;
  if (!Liviano && !Justo && !Pesado && !stats.newWeights) return <span className="text-xs text-[var(--mist-500)]">Sin feedback</span>;
  return (
    <span className="flex flex-wrap gap-1 text-[11px] font-bold">
      {Liviano > 0 && <span className="px-1.5 py-0.5 rounded bg-[var(--pulse-500)]/15 text-[var(--pulse-500)]">Liviano {Liviano}</span>}
      {Justo > 0 && <span className="px-1.5 py-0.5 rounded bg-[var(--signal-500)]/15 text-[var(--signal-500)]">Justo {Justo}</span>}
      {Pesado > 0 && <span className="px-1.5 py-0.5 rounded bg-red-500/15 text-red-400">Pesado {Pesado}</span>}
      {stats.newWeights > 0 && <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300">Pesos nuevos {stats.newWeights}</span>}
    </span>
  );
}

function RecordText({ history }: { history: ExerciseHistory }) {
  if (!history.record) return <span className="text-[var(--mist-500)]">Sin kg</span>;
  const { kg, reps, date, source } = history.record;
  return (
    <span>
      <strong className="text-[var(--mist-100)]">{fmt(kg)} kg</strong>
      <span className="text-xs text-[var(--mist-500)]"> {reps ? `× ${reps} · ` : ""}{toDm(date)}{source === "feedback" ? " · informado" : ""}</span>
    </span>
  );
}

// Rendimiento por ejercicio dentro del período: buscador, primeros 8 y "Ver todos".
// Tarjetas en el celular, tabla en pantallas grandes. Récord y evolución miran todo el historial.
export default function ExercisePerformanceList({ histories, testsByKey, periodStart, periodEnd, onOpen }: Props) {
  const [sort, setSort] = useState<SortKey>("reciente");
  const [search, setSearch] = useState("");
  const [showAll, setShowAll] = useState(false);

  // Ejercicios con sesiones en el período, ordenados
  const rows = useMemo(() => {
    const list: Row[] = histories
      .map((history) => ({ history, stats: statsInPeriod(history, periodStart, periodEnd) }))
      .filter((r): r is Row => r.stats !== null);
    if (sort === "nombre") list.sort((a, b) => a.history.name.localeCompare(b.history.name));
    if (sort === "record") list.sort((a, b) => (b.history.record?.kg ?? -1) - (a.history.record?.kg ?? -1));
    return list;
  }, [histories, periodStart, periodEnd, sort]);

  const term = exerciseKey(search);
  const matches = term ? rows.filter((r) => r.history.key.includes(term)) : rows;
  // Buscando se ve todo lo que coincide; si no, los primeros 8 hasta tocar "Ver todos"
  const visible = term || showAll ? matches : matches.slice(0, VISIBLE);
  const hidden = matches.length - visible.length;

  return (
    <section className="space-y-3">
      <h3 className="flex flex-wrap items-center gap-2 text-sm font-display font-bold uppercase tracking-wide text-[var(--mist-300)]">
        <Dumbbell size={16} className="text-[var(--signal-500)]" /> Por ejercicio
        <span className="normal-case font-sans font-medium text-[var(--mist-500)]">
          ({rows.length} {rows.length === 1 ? "ejercicio" : "ejercicios"} en el período)
        </span>
      </h3>

      {rows.length === 0 ? (
        <p className="p-6 text-center text-sm text-[var(--mist-500)] border-2 border-dashed border-[var(--line-800)] rounded-2xl">
          No hubo sesiones con ejercicios en este período.
        </p>
      ) : (
        <>
          <div className="flex flex-col sm:flex-row gap-2 sm:items-center sm:justify-between">
            <label className="relative flex-1 sm:max-w-xs">
              <span className="sr-only">Buscar ejercicio</span>
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--mist-500)] pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar ejercicio…"
                className="w-full bg-[var(--ink-800)] border border-[var(--line-800)] text-[var(--mist-100)] text-base sm:text-sm font-semibold rounded-xl pl-9 pr-3 py-2.5 outline-none focus:border-[var(--signal-500)] placeholder-[var(--mist-500)]"
              />
            </label>
            <label className="flex items-center gap-2 text-xs font-bold text-[var(--mist-500)] uppercase tracking-wider self-end sm:self-auto">
              Ordenar
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortKey)}
                className="bg-[var(--ink-800)] border border-[var(--line-800)] text-[var(--mist-100)] text-base sm:text-sm font-bold rounded-lg px-2 py-1.5 normal-case tracking-normal outline-none focus:border-[var(--signal-500)]"
              >
                <option value="reciente">Más reciente</option>
                <option value="nombre">Nombre</option>
                <option value="record">Récord</option>
              </select>
            </label>
          </div>

          {matches.length === 0 ? (
            <p className="p-4 text-center text-sm text-[var(--mist-500)]">Ningún ejercicio coincide con "{search.trim()}".</p>
          ) : (
            <>
              {/* Celular: tarjetas */}
              <ul className="sm:hidden space-y-3">
                {visible.map(({ history: h, stats }) => (
                  <li key={h.key}>
                    <button onClick={() => onOpen(h)} className="w-full text-left bg-[var(--ink-900)] border border-[var(--line-800)] rounded-2xl p-4 space-y-2 active:scale-[0.99] transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-500)]">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-bold text-[var(--mist-100)] break-words">{h.name}</p>
                          <p className="text-xs text-[var(--mist-500)]">{stats.done}/{stats.planned} sesiones hechas</p>
                        </div>
                        <Sparkline points={pointsOf(h)} unit="kg" width={96} height={34} />
                      </div>
                      <div className="text-sm text-[var(--mist-300)] flex flex-wrap gap-x-3 gap-y-1">
                        <span>Récord <RecordText history={h} /></span>
                        {h.last && <span>Último <strong className="text-[var(--mist-100)]">{fmt(h.last.kg)} kg</strong></span>}
                      </div>
                      <TestLink history={h} test={testsByKey.get(h.key)} />
                      <div className="flex items-center justify-between gap-2">
                        <Feels stats={stats} />
                        <ChevronRight size={16} className="text-[var(--mist-500)] shrink-0" />
                      </div>
                    </button>
                  </li>
                ))}
              </ul>

              {/* Pantallas grandes: tabla */}
              <div className="hidden sm:block bg-[var(--ink-900)] border border-[var(--line-800)] rounded-2xl overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-[11px] font-bold uppercase tracking-wider text-[var(--mist-500)] border-b border-[var(--line-800)]">
                      <th className="p-3 font-bold">Ejercicio</th>
                      <th className="p-3 font-bold">Récord</th>
                      <th className="p-3 font-bold">Último / evolución</th>
                      <th className="p-3 font-bold">Hechas</th>
                      <th className="p-3 font-bold">Sensación</th>
                      <th className="p-3"><span className="sr-only">Ver historial</span></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--line-800)]">
                    {visible.map(({ history: h, stats }) => (
                      <tr key={h.key} onClick={() => onOpen(h)} className="cursor-pointer hover:bg-[var(--ink-800)]/60 transition-colors align-middle">
                        <td className="p-3">
                          <p className="font-bold text-[var(--mist-100)]">{h.name}</p>
                          <TestLink history={h} test={testsByKey.get(h.key)} />
                        </td>
                        <td className="p-3 text-[var(--mist-300)]"><RecordText history={h} /></td>
                        <td className="p-3">
                          <div className="flex items-center gap-3">
                            <span className="font-bold text-[var(--mist-100)] w-16">{h.last ? `${fmt(h.last.kg)} kg` : "-"}</span>
                            <Sparkline points={pointsOf(h)} unit="kg" width={96} height={34} />
                          </div>
                        </td>
                        <td className="p-3 text-[var(--mist-300)] font-semibold">{stats.done}/{stats.planned}</td>
                        <td className="p-3"><Feels stats={stats} /></td>
                        <td className="p-3 text-right">
                          <button onClick={(e) => { e.stopPropagation(); onOpen(h); }} aria-label={`Ver historial de ${h.name}`} className="p-1.5 rounded-lg text-[var(--mist-300)] hover:bg-[var(--ink-800)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-500)]">
                            <ChevronRight size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {hidden > 0 && (
                <button
                  onClick={() => setShowAll(true)}
                  className="w-full py-3 rounded-xl border border-[var(--line-800)] bg-[var(--ink-900)] hover:bg-[var(--ink-800)] text-sm font-bold text-[var(--mist-100)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-500)]"
                >
                  Ver todos ({matches.length})
                </button>
              )}
              {showAll && !term && matches.length > VISIBLE && (
                <button
                  onClick={() => setShowAll(false)}
                  className="w-full py-2 text-sm font-bold text-[var(--mist-500)] hover:text-[var(--mist-300)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-500)] rounded-xl"
                >
                  Ver menos
                </button>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}
