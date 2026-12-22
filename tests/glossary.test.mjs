// Pruebas del glosario de ejercicios. Uso: npm run test:unit
import assert from "node:assert/strict";
import { test } from "node:test";
import { BASE_GLOSSARY } from "../src/data/baseExercises.ts";
import { cleanGlossaryInput, filterGlossary, mergeGlossary, slugify } from "../src/utils/glossary.ts";
import { getYouTubeEmbedUrl } from "../src/utils/youtube.ts";

const ex = (id, name, extra = {}) => ({ id, name, category: "Core", description: "", videoUrl: "", variants: [], ...extra });

test("la lista inicial no tiene ids ni videos repetidos y todos los links se pueden reproducir", () => {
  const ids = BASE_GLOSSARY.map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length);
  const items = BASE_GLOSSARY.flatMap((e) => [e, ...e.variants]);
  const names = items.map((i) => slugify(i.name));
  assert.equal(new Set(names).size, names.length);
  const videos = items.map((i) => i.videoUrl).filter(Boolean);
  assert.equal(new Set(videos).size, videos.length);
  videos.forEach((url) => {
    assert.ok(getYouTubeEmbedUrl(url), url);
    assert.match(url, /v=[\w-]{11}$/);
  });
});

test("la copia del coach reemplaza al original y los suyos se suman", () => {
  const base = [ex("plancha", "Plancha"), ex("slam", "Slam")];
  const own = [ex("c1_plancha", "Plancha larga", { coachId: "c1", baseId: "plancha" }), ex("x", "Abdominales", { coachId: "c1" })];
  assert.deepEqual(mergeGlossary(base, own).map((e) => e.name), ["Abdominales", "Plancha larga", "Slam"]);
  // Una copia de un ejercicio que ya no está en la lista no se pierde
  assert.equal(mergeGlossary(base, [ex("c1_viejo", "Viejo", { coachId: "c1", baseId: "viejo" })]).length, 3);
});

test("busca por nombre o variante, sin acentos, y por categoría", () => {
  const names = (search, category = null) => filterGlossary(BASE_GLOSSARY, search, category).map((e) => e.name);
  assert.ok(names("bulgara").includes("Sentadilla búlgara"));
  assert.deepEqual(names("goblet"), ["Sentadilla"]);
  assert.deepEqual(names("sentadilla", "Core"), []);
});

test("limpia el formulario y avisa lo que falta", () => {
  assert.ok("error" in cleanGlossaryInput(ex("1", "  ")));
  assert.ok("error" in cleanGlossaryInput(ex("1", "A", { videoUrl: "javascript:alert(1)" })));
  assert.ok("error" in cleanGlossaryInput(ex("1", "A", { variants: [{ id: "v", name: "", videoUrl: "https://youtu.be/x" }] })));
  const ok = cleanGlossaryInput(ex("1", " A ", { variants: [{ id: "v", name: " ", videoUrl: "" }, { id: "w", name: " B ", videoUrl: "" }] }));
  assert.equal(ok.data.name, "A");
  assert.deepEqual(ok.data.variants, [{ id: "w", name: "B", videoUrl: "" }]);
});
