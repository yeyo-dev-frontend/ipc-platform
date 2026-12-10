// Mantiene al día los datos públicos sin recargar la página: consulta al abrir, cada
// pocos segundos mientras la pestaña está visible y en cuanto la persona vuelve a ella
// (cambio de pestaña, foco de la ventana o vuelta de la conexión). Con la pestaña oculta
// no consulta nada.
export const LIVE_REFRESH_INTERVAL_MS = 15_000;
const MIN_GAP_MS = 2_000;

export function startLiveRefresh(
  load,
  {
    intervalMs = LIVE_REFRESH_INTERVAL_MS,
    minGapMs = MIN_GAP_MS,
    doc = document,
    win = window,
  } = {},
) {
  let stopped = false;
  let controller = null;
  let lastRunAt = 0;
  let timer = null;

  function schedule() {
    clearTimeout(timer);
    if (!stopped && doc.visibilityState === "visible")
      timer = setTimeout(() => run(true), intervalMs);
  }

  async function run(force = false) {
    if (stopped || doc.visibilityState !== "visible") return;
    if (!force && Date.now() - lastRunAt < minGapMs) return;
    lastRunAt = Date.now();
    controller?.abort();
    const current = new AbortController();
    controller = current;
    clearTimeout(timer);
    try {
      await load(current.signal);
    } catch {
      // Se conservan los últimos datos; el siguiente ciclo lo vuelve a intentar.
    } finally {
      if (controller === current) schedule();
    }
  }

  function resume() {
    if (doc.visibilityState === "visible") run();
    else {
      clearTimeout(timer);
      controller?.abort();
    }
  }

  doc.addEventListener("visibilitychange", resume);
  win.addEventListener("focus", resume);
  win.addEventListener("online", resume);
  run(true);

  return () => {
    stopped = true;
    clearTimeout(timer);
    controller?.abort();
    doc.removeEventListener("visibilitychange", resume);
    win.removeEventListener("focus", resume);
    win.removeEventListener("online", resume);
  };
}
