export interface SparkPoint {
  id: string;
  date: string; // ISO "yyyy-MM-dd"
  value: number;
}

interface Props {
  points: SparkPoint[];
  unit: string;
  width?: number;
  height?: number;
}

const PAD = 5;

const fmt = (n: number) => n.toLocaleString("es-AR", { maximumFractionDigits: 1 });
const toDmy = (iso: string) => iso.split("-").reverse().join("/");

// Evolución de un valor en el tiempo: una sola serie, línea de 2px con puntos.
// Cada punto tiene su tooltip (fecha y valor) y el gráfico entero una descripción.
export default function Sparkline({ points, unit, width = 120, height = 40 }: Props) {
  if (points.length < 2) return null;
  const values = points.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const xy = points.map((p, i) => ({
    p,
    x: PAD + (i * (width - PAD * 2)) / (points.length - 1),
    y: max === min ? height / 2 : PAD + ((max - p.value) * (height - PAD * 2)) / span,
  }));
  const label = `Evolución: ${points.map((p) => `${toDmy(p.date)} ${fmt(p.value)} ${unit}`).join(", ")}`;

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label} className="shrink-0 overflow-visible">
      <polyline
        points={xy.map(({ x, y }) => `${x},${y}`).join(" ")}
        fill="none"
        stroke="var(--signal-500)"
        strokeWidth={2}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {xy.map(({ p, x, y }, i) => (
        <circle key={p.id} cx={x} cy={y} r={i === xy.length - 1 ? 4.5 : 3.5} fill="var(--signal-500)" stroke="var(--ink-900)" strokeWidth={2}>
          <title>{`${toDmy(p.date)} · ${fmt(p.value)} ${unit}`}</title>
        </circle>
      ))}
    </svg>
  );
}
