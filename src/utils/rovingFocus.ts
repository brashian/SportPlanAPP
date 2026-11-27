// Navegación con flechas en grupos de botones (pestañas, radio buttons):
// devuelve el índice al que hay que moverse, o null si la tecla no aplica.
// ← → (y ↑ ↓) dan la vuelta al llegar al final; Inicio y Fin van a los extremos.
export function rovingIndex(key: string, current: number, count: number): number | null {
  if (count === 0) return null;
  switch (key) {
    case "ArrowRight":
    case "ArrowDown":
      return (current + 1) % count;
    case "ArrowLeft":
    case "ArrowUp":
      return (current - 1 + count) % count;
    case "Home":
      return 0;
    case "End":
      return count - 1;
    default:
      return null;
  }
}
