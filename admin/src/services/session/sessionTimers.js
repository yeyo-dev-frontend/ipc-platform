import { logoutSession } from "./logoutSession";
import { isRecoveryPending } from "./recoveryPending";
import { refreshSession } from "./refreshSession";
import { broadcastLogout, subscribeChannel } from "./sessionChannel";
import { SESSION_LOCK_MS, isLocked, setLocked } from "./sessionLockState";
import {
  EXPIRED_NOTICE,
  SESSION_IDLE_MS,
  applySession,
  getLastActivityAt,
  getSession,
  setLastActivityAt,
} from "./sessionStore";

let jwtTimer = null;
let idleTimer = null;

export async function expireIdleSession() {
  if (!getSession()) return;
  try {
    await logoutSession(EXPIRED_NOTICE);
  } catch {
    applySession(null, EXPIRED_NOTICE);
    broadcastLogout(EXPIRED_NOTICE);
  }
}

// A los 10 minutos sin uso se bloquea; a los 30 la sesión vence y se vuelve al acceso.
function checkIdle() {
  clearTimeout(idleTimer);
  if (!getSession()) return;
  const idleFor = Date.now() - getLastActivityAt();
  if (idleFor >= SESSION_IDLE_MS) {
    expireIdleSession();
    return;
  }
  if (!isLocked() && idleFor >= SESSION_LOCK_MS) setLocked(true);
  const next = isLocked()
    ? SESSION_IDLE_MS - idleFor
    : SESSION_LOCK_MS - idleFor;
  idleTimer = setTimeout(checkIdle, next);
}

export function syncSessionTimers(session) {
  clearTimeout(jwtTimer);
  clearTimeout(idleTimer);
  if (!session) return;
  const delay = Math.max(0, session.expiresAt - Date.now());
  jwtTimer = setTimeout(() => {
    const current = getSession();
    if (current && getLastActivityAt() > current.obtainedAt) {
      refreshSession().catch(() => {});
    }
  }, delay);
  checkIdle();
}

subscribeChannel((data) => {
  if (data?.type === "session" && data.session) {
    if (isRecoveryPending()) return;
    if (Number.isFinite(data.activityAt)) {
      setLastActivityAt(Math.max(getLastActivityAt(), data.activityAt));
    }
    // Otra pestaña se desbloqueó (su actividad es reciente): esta también.
    if (Date.now() - getLastActivityAt() < SESSION_LOCK_MS) setLocked(false);
    applySession(data.session, "");
  } else if (data?.type === "logout") {
    applySession(null, data.notice || "");
  } else if (data?.type === "activity" && Number.isFinite(data.at)) {
    setLastActivityAt(Math.max(getLastActivityAt(), data.at));
  }
});
