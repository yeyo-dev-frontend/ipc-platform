import assert from "node:assert/strict";
import test from "node:test";
import { itemHeading } from "../src/helpers/itemHeading.js";

test("itemHeading combina número y título escrito, y recorta títulos largos", () => {
  assert.equal(itemHeading("Pilar", 4, ""), "Pilar 5");
  assert.equal(itemHeading("Pilar", 4, "  Convivencia   sana "), "Pilar 5 · Convivencia sana");
  const long = itemHeading("Paso", 0, "a".repeat(60));
  assert.ok(long.endsWith("…"));
  assert.equal(long.length, "Paso 1 · ".length + 40);
});
