import assert from "node:assert/strict";
import test from "node:test";
import { auditActionInfo } from "../src/helpers/auditMeta.js";
import {
  AGREEMENT_ICON_OPTIONS,
  ALUMNI_STAT_ICON_OPTIONS,
  areContentValuesEqual,
  contentStatusMeta,
  fieldErrorFor,
  STAT_PREFIX_OPTIONS,
  TIMELINE_ICON_OPTIONS,
  WELLBEING_ICON_OPTIONS,
} from "../src/helpers/contentMeta.js";

test("contentStatusMeta distingue estado base, borrador, publicado y borrador pendiente", () => {
  assert.deepEqual(
    contentStatusMeta({
      isPublished: false,
      hasDraftChanges: false,
      publishedVersion: 0,
    }),
    { label: "Texto original del sitio", variant: "neutral" },
  );

  assert.deepEqual(
    contentStatusMeta({
      isPublished: false,
      hasDraftChanges: true,
      publishedVersion: 0,
    }),
    { label: "Borrador sin publicar", variant: "institutional" },
  );

  assert.deepEqual(
    contentStatusMeta({
      isPublished: true,
      hasDraftChanges: false,
      publishedVersion: 2,
    }),
    { label: "En la web", variant: "success" },
  );

  assert.deepEqual(
    contentStatusMeta({
      isPublished: true,
      hasDraftChanges: true,
      publishedVersion: 2,
    }),
    { label: "En la web · con cambios pendientes", variant: "warning" },
  );
});

test("areContentValuesEqual y fieldErrorFor resuelven rutas directas y prefijadas con data.", () => {
  assert.equal(areContentValuesEqual({ a: 1, b: [2] }, { a: 1, b: [2] }), true);
  assert.equal(areContentValuesEqual({ a: 1 }, { a: 2 }), false);

  const fields = {
    "data.items.0.amount": "El importe no puede ser negativo.",
    summary: "Muy largo",
  };
  assert.equal(
    fieldErrorFor(fields, "items.0.amount"),
    "El importe no puede ser negativo.",
  );
  assert.equal(fieldErrorFor(fields, "summary"), "Muy largo");
  assert.equal(fieldErrorFor(fields, "missing"), "");
});

test("las opciones de select en contenido exponen texto visible para el átomo Select", () => {
  for (const list of [
    AGREEMENT_ICON_OPTIONS,
    STAT_PREFIX_OPTIONS,
    TIMELINE_ICON_OPTIONS,
    ALUMNI_STAT_ICON_OPTIONS,
    WELLBEING_ICON_OPTIONS,
  ]) {
    assert.ok(list.length > 0);
    for (const option of list) {
      assert.equal(typeof option.text, "string");
      assert.ok(option.text.trim().length > 0);
    }
  }
});

test("auditActionInfo reconoce las acciones de contenido institucional", () => {
  assert.equal(
    auditActionInfo("content.published").label,
    "Bloque de contenido publicado",
  );
  assert.equal(auditActionInfo("content.published").severity, "success");
  assert.equal(
    auditActionInfo("content.restored").label,
    "Revisión de contenido restaurada",
  );
  assert.equal(auditActionInfo("content.restored").categoryLabel, "Contenido");
});
