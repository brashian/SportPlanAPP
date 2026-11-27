// Tandas para borrar la actividad del atleta. Uso: npm run test:unit
import assert from "node:assert/strict";
import { test } from "node:test";
import { BATCH_LIMIT, chunk } from "../src/utils/chunk.ts";

test("parte en tandas sin pasar el límite", () => {
  assert.deepEqual(chunk([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]]);
  assert.deepEqual(chunk([], 2), []);
  const groups = chunk(Array.from({ length: 1000 }, (_, i) => i), BATCH_LIMIT);
  assert.equal(groups.length, 3);
  assert.ok(groups.every((g) => g.length <= BATCH_LIMIT));
  assert.ok(BATCH_LIMIT < 500);
});
