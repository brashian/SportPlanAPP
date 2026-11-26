import type { TestPoint } from "../../../../utils/athleteTests";

interface Props {
  points: TestPoint[];
  unit: string;
}

const W = 120;
const H = 40;
const PAD = 5;

const fmt = (n: number) => n.toLocaleString("es-AR", { maximumFractionDigits: 1 });
const toDmy = (iso: string) => iso.split("-").reverse().join("/");

// Evolución de una prueba: una sola serie, línea de 2px con puntos.
// Cada punto tiene su tooltip (fecha y valor) y el gráfico entero una descripción.
export default function TestSparkline({ points, unit }: Props) {
  if (points.length < 2) return null;
  const scores = points.map((p) => p.score);
  const min = Math.min(...scores);
  const max = Math.max(...scores);
  const span = max - min || 1;
  const xy = points.map((p, i) => ({
    p,
    x: PAD + (i * (W - PAD * 2)) / (points.length - 1),
    y: max === min ? H / 2 : PAD + ((max - p.score) * (H - PAD * 2)) / span,
  }));
  const label = `Evolución: ${points.map((p) => `${toDmy(p.date)} ${fmt(p.score)} ${unit}`).join(", ")}`;

  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className="shrink-0 overflow-visible">
      <polyline
        points={xy.map(({ x, y }) => `${x},${y}`).join(" ")}
        fill="none"
        stroke="var(--signal-500)"
        strokeWidth={2}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {xy.map(({ p, x, y }, i) => (
        <circle key={p.test.id} cx={x} cy={y} r={i === xy.length - 1 ? 4.5 : 3.5} fill="var(--signal-500)" stroke="var(--ink-900)" strokeWidth={2}>
          <title>{`${toDmy(p.date)} · ${fmt(p.score)} ${unit}`}</title>
        </circle>
      ))}
    </svg>
  );
}
