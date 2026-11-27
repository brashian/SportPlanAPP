// Firestore admite hasta 500 operaciones por lote: dejamos margen
export const BATCH_LIMIT = 450;

export function chunk<T>(items: T[], size: number): T[][] {
  const result: T[][] = [];
  for (let i = 0; i < items.length; i += size) result.push(items.slice(i, i + size));
  return result;
}
