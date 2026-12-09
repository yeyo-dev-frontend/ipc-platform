// Bloqueo por inactividad (el servidor lo exige con 423 SESSION_LOCKED). El panel
// queda montado debajo de la pantalla de bloqueo para no perder lo que se editaba.
export const SESSION_LOCK_MS = 10 * 60_000;
export const LOCKED_NOTICE =
  "El panel se bloqueó por inactividad. Escribe el código del autenticador para continuar.";

const listeners = new Set();
let locked = false;
// CSRF para desbloquear cuando el bloqueo se detecta al recargar (aún sin JWT).
let lockedCsrf = "";

export const isLocked = () => locked;
export const getLockedCsrf = () => lockedCsrf;

export function setLocked(next, csrfToken = "") {
  if (csrfToken) lockedCsrf = csrfToken;
  if (!next) lockedCsrf = "";
  if (locked === next) return;
  locked = next;
  for (const listener of listeners) listener(locked);
}

export function observeLock(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const isLockedError = (error) =>
  error?.status === 423 || error?.code === "SESSION_LOCKED";
