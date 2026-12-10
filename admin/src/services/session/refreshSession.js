import { sessionCommand } from "./sessionCommand";
import { isRecoveryPending } from "./recoveryPending";
import { broadcastLogout, broadcastSession } from "./sessionChannel";
import { pauseForBroadcast, withSessionLock } from "./sessionLock";
import { isLockedError, setLocked } from "./sessionLockState";
import {
  EXPIRED_NOTICE,
  applySession,
  getLastActivityAt,
  getSession,
  setNextRetryAt,
  shareRefresh,
} from "./sessionStore";

// notice: aviso al volver al acceso si el servidor ya no acepta la sesión.
export function refreshSession(notice = EXPIRED_NOTICE) {
  const previousToken = getSession()?.accessToken;
  if (!previousToken) return Promise.resolve(null);
  return shareRefresh(() =>
    withSessionLock(async () => {
      const current = getSession();
      if (!current || isRecoveryPending()) return null;
      if (
        current.accessToken !== previousToken &&
        current.expiresAt > Date.now()
      ) {
        return current;
      }
      try {
        const session = await sessionCommand("refresh", current.csrfToken);
        if (isRecoveryPending()) return null;
        setNextRetryAt(0);
        applySession(session, "");
        broadcastSession(session, getLastActivityAt());
        await pauseForBroadcast();
        return session;
      } catch (error) {
        if (isLockedError(error)) {
          setLocked(true);
          throw error;
        }
        if (error.status === 401) {
          applySession(null, notice);
          broadcastLogout(notice);
          await pauseForBroadcast();
          return null;
        }
        setNextRetryAt(Date.now() + 5_000);
        throw error;
      }
    }),
  );
}
