import { getAuth } from "../authRequest";
import { refreshSession } from "./refreshSession";
import { isLocked, isLockedError, setLocked } from "./sessionLockState";
import { getLastActivityAt, getSession } from "./sessionStore";

// Cada pocos segundos (y al volver a la pestaña) se confirma que la sesión sigue
// abierta en el servidor. Si un administrador cambió el rol de la cuenta o la
// desactivó, sus sesiones se revocan y aquí se detecta: el panel vuelve al acceso
// en lugar de seguir mostrando las áreas del rol anterior.
export const SESSION_WATCH_MS = 15_000;
// Sin uso real no se consulta: el servidor cuenta estas consultas como presencia y
// un monitor desatendido no debe mantener viva la sesión (igual que useAutoRefresh).
const WATCH_IDLE_PAUSE_MS = 5 * 60_000;
export const CLOSED_NOTICE =
  "Tu sesión se cerró porque cambiaron los accesos de tu cuenta (por ejemplo, tu rol). Vuelve a iniciar sesión.";

let timer = null;
let watching = false;
let checking = false;

async function check() {
  const current = getSession();
  if (
    !current ||
    checking ||
    isLocked() ||
    document.visibilityState !== "visible" ||
    Date.now() >= current.expiresAt ||
    Date.now() - getLastActivityAt() > WATCH_IDLE_PAUSE_MS
  )
    return;
  checking = true;
  try {
    await getAuth("me", 200, current.accessToken);
  } catch (error) {
    if (isLockedError(error)) setLocked(true);
    // 401 con un token vigente: la sesión fue revocada. La renovación lo confirma
    // (y cierra el panel en todas las pestañas) o, si solo era el token, lo renueva.
    else if (
      error.status === 401 &&
      getSession()?.accessToken === current.accessToken
    )
      await refreshSession(CLOSED_NOTICE).catch(() => {});
  } finally {
    checking = false;
  }
}

function onResume() {
  if (document.visibilityState === "visible") check();
}

export function syncSessionWatch(session) {
  clearInterval(timer);
  timer = null;
  const enable = Boolean(session);
  if (enable) timer = setInterval(check, SESSION_WATCH_MS);
  if (watching === enable) return;
  watching = enable;
  if (enable) {
    document.addEventListener("visibilitychange", onResume);
    window.addEventListener("online", onResume);
  } else {
    document.removeEventListener("visibilitychange", onResume);
    window.removeEventListener("online", onResume);
  }
}
