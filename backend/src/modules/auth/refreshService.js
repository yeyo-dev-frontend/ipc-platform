import { AppError } from "../../middleware/errors.js";
import { digest, equalSecret, newToken } from "./authCrypto.js";
import { createMfaCrypto } from "./mfaCrypto.js";
import { UNLOCK_MAX_ATTEMPTS } from "./authSettings.js";
import { isSessionActive, sessionLocked, unauthorized } from "./sessionPolicy.js";

export function createRefreshService(repository, tokens, config) {
  const crypto = createMfaCrypto(config.mfaEncryptionKey);
  const find = async (token) => {
    if (!/^[A-Za-z0-9_-]{43}$/.test(token ?? "")) throw unauthorized();
    const record = await repository.findRefresh(digest(token));
    if (!record) throw unauthorized();
    return record;
  };
  const verifyCsrf = (sessionId, csrf) => {
    if (!equalSecret(csrf, tokens.csrf(sessionId))) {
      throw new AppError(403, "INVALID_CSRF", "Token de seguridad inválido.");
    }
  };
  return {
    async refresh(token, csrf, requestId) {
      const record = await find(token);
      verifyCsrf(record.sessionId, csrf);
      const refreshToken = newToken();
      const result = await repository.rotateRefresh(digest(token), digest(refreshToken), requestId);
      if (result.error === "SESSION_LOCKED") throw sessionLocked();
      if (result.error)
        throw new AppError(
          401,
          result.error,
          "La sesión no puede renovarse. Inicia sesión nuevamente.",
        );
      return {
        ...(await tokens.issue(result.session)),
        refreshToken,
        admin: result.session.admin,
        csrfToken: tokens.csrf(record.sessionId),
        sessionExpiresAt: result.session.expiresAt,
      };
    },
    async refreshCsrf(token) {
      const record = await find(token);
      if (record.usedAt || !isSessionActive(record.session)) throw unauthorized();
      return tokens.csrf(record.sessionId);
    },
    // Pantalla de bloqueo: código nuevo del autenticador sobre la sesión que ya existe.
    async unlock(token, csrf, code, requestId) {
      const record = await find(token);
      verifyCsrf(record.sessionId, csrf);
      if (record.usedAt || !isSessionActive(record.session)) throw unauthorized();
      const attemptsKey = digest("unlock:" + record.sessionId);
      try {
        await repository.limit(attemptsKey, UNLOCK_MAX_ATTEMPTS, 15 * 60_000);
      } catch (error) {
        if (error.status !== 429) throw error;
        await repository.revokeLockedSession(record.sessionId, requestId);
        throw new AppError(
          401,
          "UNLOCK_BLOCKED",
          "Demasiados códigos incorrectos. Por seguridad se cerró la sesión.",
        );
      }
      const admin = await repository.findByEmail(record.session.admin.email);
      const step =
        admin?.isActive && admin.mfaSecret
          ? crypto.step(crypto.decrypt(admin.mfaSecret, admin.id), code, admin.mfaLastStep)
          : null;
      if (step === null) {
        if (admin) await repository.recordAuthFailure("auth.unlock_failed", admin.id, requestId);
        throw new AppError(
          422,
          "INVALID_MFA",
          "El código no es correcto o ya se usó. Espera uno nuevo.",
        );
      }
      const refreshToken = newToken();
      const session = await repository.unlockSession(
        digest(token),
        digest(refreshToken),
        { admin, step },
        requestId,
      );
      await repository.resetLimit(attemptsKey);
      return {
        ...(await tokens.issue(session)),
        refreshToken,
        admin: session.admin,
        csrfToken: tokens.csrf(record.sessionId),
        sessionExpiresAt: session.expiresAt,
      };
    },
    async logout(token, csrf, requestId) {
      const record = await find(token);
      verifyCsrf(record.sessionId, csrf);
      await repository.logout(record.sessionId, requestId);
    },
  };
}
