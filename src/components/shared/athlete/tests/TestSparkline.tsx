import type { TestPoint } from "../../../../utils/athleteTests";
import Sparkline from "../../charts/Sparkline";

interface Props {
  points: TestPoint[];
  unit: string;
}

// Evolución de una prueba (1RM estimado o cm) entre testeos
export default function TestSparkline({ points, unit }: Props) {
  return <Sparkline points={points.map((p) => ({ id: p.test.id, date: p.date, value: p.score }))} unit={unit} />;
}
