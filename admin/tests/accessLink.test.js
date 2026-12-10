import assert from "node:assert/strict";
import test from "node:test";
import { clearAccessLink, parseAccessLink } from "../src/helpers/accessLink.js";

const token = "Ab_-".repeat(10) + "xyz";

test("reconoce los enlaces de activación y recuperación del correo", () => {
  assert.deepEqual(parseAccessLink(`#activar=${token}`), { mode: "activate", token });
  assert.deepEqual(parseAccessLink(`#recuperar=${token}`), { mode: "recover", token });
});

test("ignora fragmentos ajenos o códigos con otra forma", () => {
  for (const hash of ["", "#", "#activar=", `#activar=${token}x`, `#otro=${token}`, "#activar=<script>"])
    assert.equal(parseAccessLink(hash), null);
});

test("al limpiar el enlace se conserva la ruta y la consulta", () => {
  const calls = [];
  const history = { state: { k: 1 }, replaceState: (...args) => calls.push(args) };
  clearAccessLink({ hash: `#activar=${token}`, pathname: "/admin/", search: "?a=1" }, history);
  assert.deepEqual(calls, [[{ k: 1 }, "", "/admin/?a=1"]]);
});
