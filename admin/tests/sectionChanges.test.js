import assert from "node:assert/strict";
import test from "node:test";
import { restoreSection, sectionHasChanges } from "../src/helpers/sectionChanges.js";

test("sectionHasChanges compara solo los campos de la sección e ignora claves internas", () => {
  const live = { title: "Contabilidad", items: [{ title: "A" }] };
  const keyed = [{ title: "A", [Symbol("key")]: 1 }];
  assert.equal(sectionHasChanges({ title: "Contabilidad", items: keyed }, live, ["items"]), false);
  assert.equal(sectionHasChanges({ title: "Otra", items: keyed }, live, ["items"]), false);
  assert.equal(sectionHasChanges({ title: "Otra", items: keyed }, live, ["title"]), true);
  assert.equal(sectionHasChanges({ crop: undefined }, {}, ["crop"]), false);
  assert.equal(sectionHasChanges(null, live, ["title"]), false);
});

test("restoreSection copia lo publicado sin compartir referencias", () => {
  const live = { items: [{ title: "A" }], title: "X" };
  const restored = restoreSection(live, ["items", "missing"]);
  assert.deepEqual(restored, { items: [{ title: "A" }], missing: undefined });
  restored.items[0].title = "B";
  assert.equal(live.items[0].title, "A");
});
