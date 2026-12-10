import { refreshSession } from "./refreshSession";
import { broadcastActivity, broadcastSession } from "./sessionChannel";
import {
  SESSION_IDLE_MS,
  applySession,
  getLastActivityAt,
  getNextRetryAt,
  getSession,
  setLastActivityAt,
  setNextRetryAt,
  setSessionHook,
} from "./sessionStore";
import { postAuth } from "../authRequest";
import {
  SESSION_LOCK_MS,
  isLocked,
  isLockedError,
  setLocked,
} from "./sessionLockState";
import { expireIdleSession, syncSessionTimers } from "./sessionTimers";
import { syncSessionWatch } from "./sessionWatch";

// El servidor solo cuenta como actividad este aviso (las consultas automáticas no):
// se envía como mucho una vez por minuto, con un envío final para el último tramo.
export const ACTIVITY_PING_MS = 60_000;

const ACTIVITY_EVENTS = [
  "pointerdown",
  "pointermove",
  "keydown",
  "keyup",
  "wheel",
  "touchstart",
  "focus",
];

let lastBroadcastAt = 0;
let listeningActivity = false;
let lastPingAt = 0;
let trailingPing = null;

function sendActivityPing() {
  const current = getSession();
  if (!current || isLocked()) return;
  lastPingAt = Date.now();
  postAuth("activity", {}, 204, current.csrfToken, current.accessToken).catch(
    (error) => {
      if (isLockedError(error)) setLocked(true);
      else if (error.status === 401 || error.status === 403) lastPingAt = 0;
    },
  );
}

function scheduleActivityPing(now) {
  if (now - lastPingAt >= ACTIVITY_PING_MS) {
    clearTimeout(trailingPing);
    trailingPing = null;
    sendActivityPing();
    return;
  }
  if (trailingPing) return;
  trailingPing = setTimeout(() => {
    trailingPing = null;
    sendActivityPing();
  }, lastPingAt + ACTIVITY_PING_MS - now);
}

function onActivity(event) {
  const current = getSession();
  if (!current) return;
  if (
    event?.type === "visibilitychange" &&
    document.visibilityState === "hidden"
  ) {
    return;
  }
  if (
    event?.target instanceof Element &&
    event.target.closest("[data-logout]")
  ) {
    return;
  }
  const now = Date.now();
  if (now - getLastActivityAt() >= SESSION_IDLE_MS) {
    expireIdleSession();
    return;
  }
  // Bloqueado: mover el ratón no reabre el panel; solo el código del autenticador.
  if (isLocked()) return;
  if (now - getLastActivityAt() >= SESSION_LOCK_MS) {
    setLocked(true);
    return;
  }
  setLastActivityAt(now);
  scheduleActivityPing(now);
  if (now - lastBroadcastAt > 5_000) {
    lastBroadcastAt = now;
    broadcastActivity(now);
  }
  if (now >= current.expiresAt && now >= getNextRetryAt()) {
    refreshSession().catch(() => {});
  }
}

function setActivityListeners(enabled) {
  if (listeningActivity === enabled) return;
  listeningActivity = enabled;
  for (const type of ACTIVITY_EVENTS) {
    if (enabled) window.addEventListener(type, onActivity, { passive: true });
    else window.removeEventListener(type, onActivity);
  }
  if (enabled) document.addEventListener("visibilitychange", onActivity);
  else document.removeEventListener("visibilitychange", onActivity);
}

setSessionHook((session) => {
  setActivityListeners(Boolean(session));
  if (!session) {
    clearTimeout(trailingPing);
    trailingPing = null;
    lastPingAt = 0;
  }
  syncSessionTimers(session);
  syncSessionWatch(session);
});

export function acceptSession(session) {
  setLastActivityAt(Date.now());
  lastPingAt = Date.now();
  setNextRetryAt(0);
  applySession(session, "");
  broadcastSession(session, getLastActivityAt());
}
