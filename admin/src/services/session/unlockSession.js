import { broadcastSession } from "./sessionChannel";
import { sessionCommand } from "./sessionCommand";
import { pauseForBroadcast, withSessionLock } from "./sessionLock";
import { getLockedCsrf, setLocked } from "./sessionLockState";
import {
  EXPIRED_NOTICE,
  applySession,
  getSession,
  setLastActivityAt,
  setNextRetryAt,
} from "./sessionStore";

// Desbloqueo con código nuevo del autenticador: el servidor rota la renovación
// y entrega un JWT nuevo; las demás pestañas se desbloquean con el aviso compartido.
export function unlockSession(code) {
  return withSessionLock(async () => {
    const csrfToken = getSession()?.csrfToken || getLockedCsrf();
    try {
      const session = await sessionCommand("unlock", csrfToken, { code });
      const now = Date.now();
      setLastActivityAt(now);
      setNextRetryAt(0);
      setLocked(false);
      applySession(session, "");
      broadcastSession(session, now);
      await pauseForBroadcast();
      return session;
    } catch (error) {
      if (error.status === 401) {
        applySession(null, error.message || EXPIRED_NOTICE);
        await pauseForBroadcast();
      }
      throw error;
    }
  });
}
