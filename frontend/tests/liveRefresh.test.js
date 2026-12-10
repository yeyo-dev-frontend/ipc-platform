import assert from "node:assert/strict";
import test from "node:test";
import { startLiveRefresh } from "../src/helpers/liveRefresh.js";

function fakeTarget() {
  const listeners = {};
  return {
    visibilityState: "visible",
    addEventListener: (type, fn) => ((listeners[type] ??= new Set()).add(fn)),
    removeEventListener: (type, fn) => listeners[type]?.delete(fn),
    emit: (type) => listeners[type]?.forEach((fn) => fn()),
    count: () => Object.values(listeners).reduce((sum, set) => sum + set.size, 0),
  };
}

const flush = () => new Promise((resolve) => globalThis.setImmediate(resolve));

test("consulta al abrir, cada intervalo y al volver a la pestaña; oculta no consulta", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  const doc = fakeTarget();
  const win = fakeTarget();
  let calls = 0;
  const stop = startLiveRefresh(async () => calls++, {
    intervalMs: 15_000,
    minGapMs: 2_000,
    doc,
    win,
  });
  await flush();
  assert.equal(calls, 1);

  t.mock.timers.tick(15_000);
  await flush();
  assert.equal(calls, 2);

  // Volver a la ventana justo después de una consulta no repite la petición.
  win.emit("focus");
  await flush();
  assert.equal(calls, 2);

  // Pestaña oculta: no hay consultas periódicas.
  doc.visibilityState = "hidden";
  doc.emit("visibilitychange");
  t.mock.timers.tick(60_000);
  await flush();
  assert.equal(calls, 2);

  // Al volver se consulta al instante (por ejemplo, tras publicar en el panel).
  doc.visibilityState = "visible";
  doc.emit("visibilitychange");
  await flush();
  assert.equal(calls, 3);

  stop();
  assert.equal(doc.count() + win.count(), 0);
  t.mock.timers.tick(60_000);
  await flush();
  assert.equal(calls, 3);
});

test("un fallo no detiene las consultas siguientes", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  const doc = fakeTarget();
  let calls = 0;
  const stop = startLiveRefresh(
    async () => {
      calls++;
      throw new Error("sin conexión");
    },
    { intervalMs: 10_000, doc, win: fakeTarget() },
  );
  await flush();
  t.mock.timers.tick(10_000);
  await flush();
  assert.equal(calls, 2);
  stop();
});
