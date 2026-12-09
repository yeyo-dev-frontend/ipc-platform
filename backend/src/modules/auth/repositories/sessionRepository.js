import { publicAdmin } from "../../admins/adminRepository.js";
import { recordAudit } from "../../audit/auditRepository.js";
import { consumeProof } from "../reauthProof.js";
import { isSessionActive, isSessionLocked, sessionLocked, unauthorized } from "../sessionPolicy.js";
import {
  AUDIT_UNLOCK_MS,
  SESSION_IDLE_MS,
  SESSION_LOCK_MS,
  SESSION_MAX_MS,
  SESSION_TOUCH_MS,
} from "../authSettings.js";

export function createSessionRepository(db) {
  const transact = (fn) => (db.$transaction ? db.$transaction(fn) : fn(db));
  return {
    async createSession(admin, tokenHash, oldHash, requestId) {
      return transact(async (tx) => {
        const current = await tx.admin.findUnique({ where: { id: admin.id } });
        if (!current?.isActive || current.passwordHash !== admin.passwordHash) throw unauthorized();
        if (oldHash) {
          const old = await tx.refreshToken.findUnique({ where: { tokenHash: oldHash } });
          if (old)
            await tx.session.update({
              where: { id: old.sessionId },
              data: { revokedAt: new Date() },
            });
        }
        const session = await tx.session.create({
          data: {
            adminId: admin.id,
            expiresAt: new Date(Date.now() + SESSION_MAX_MS),
            refreshTokens: { create: { tokenHash } },
          },
          include: { admin: { select: publicAdmin } },
        });
        await recordAudit(tx, "auth.login", admin.id, admin.id, requestId);
        return session;
      });
    },
    async session(sessionId, adminId) {
      const session = await db.session.findUnique({
        where: { id: sessionId },
        include: { admin: { select: publicAdmin } },
      });
      if (!session || session.adminId !== adminId || !isSessionActive(session)) {
        throw unauthorized();
      }
      if (isSessionLocked(session)) throw sessionLocked();
      const now = new Date();
      // Solo se escribe si pasó SESSION_TOUCH_MS: evita un UPDATE por cada petición.
      if (now.getTime() - session.lastSeenAt.getTime() >= SESSION_TOUCH_MS) {
        const touched = await db.session.updateMany({
          where: {
            id: sessionId,
            adminId,
            revokedAt: null,
            expiresAt: { gt: now },
            lastSeenAt: { gt: new Date(now.getTime() - SESSION_IDLE_MS) },
            admin: { isActive: true },
          },
          data: { lastSeenAt: now },
        });
        if (touched.count !== 1) throw unauthorized();
      }
      return { admin: session.admin, sessionId, auditUnlockedUntil: session.auditUnlockedUntil };
    },
    // Actividad real de la persona (aviso del panel): mantiene la sesión sin bloquear.
    async markActive(sessionId) {
      const now = new Date();
      const result = await db.session.updateMany({
        where: {
          id: sessionId,
          revokedAt: null,
          activeAt: { gt: new Date(now.getTime() - SESSION_LOCK_MS) },
        },
        data: { activeAt: now },
      });
      if (result.count !== 1) throw sessionLocked();
    },
    // Desbloqueo con código del autenticador: rota el refresh token como una renovación.
    async unlockSession(tokenHash, nextHash, proof, requestId) {
      return db.$transaction(async (tx) => {
        const existing = await tx.refreshToken.findUnique({ where: { tokenHash } });
        if (!existing) throw unauthorized();
        await tx.$queryRaw`SELECT id FROM sessions WHERE id = ${existing.sessionId}::uuid FOR UPDATE`;
        const token = await tx.refreshToken.findUnique({ where: { tokenHash } });
        if (!token || token.usedAt) throw unauthorized();
        const actor = { sessionId: token.sessionId };
        await consumeProof(tx, actor, proof);
        await tx.refreshToken.update({ where: { id: token.id }, data: { usedAt: new Date() } });
        await tx.refreshToken.create({ data: { sessionId: token.sessionId, tokenHash: nextHash } });
        const now = new Date();
        const session = await tx.session.update({
          where: { id: token.sessionId },
          data: { activeAt: now, lastSeenAt: now, auditUnlockedUntil: null },
          include: { admin: { select: publicAdmin } },
        });
        await recordAudit(tx, "auth.unlock", session.adminId, session.adminId, requestId);
        return session;
      });
    },
    // Demasiados códigos erróneos en la pantalla de bloqueo: se cierra la sesión.
    async revokeLockedSession(sessionId, requestId) {
      await db.$transaction(async (tx) => {
        const session = await tx.session.update({
          where: { id: sessionId },
          data: { revokedAt: new Date() },
        });
        await recordAudit(tx, "auth.unlock_blocked", session.adminId, session.adminId, requestId);
      });
    },
    async openAudit(actor, proof, requestId) {
      return db.$transaction(async (tx) => {
        const role = await consumeProof(tx, actor, proof);
        if (role !== "admin") throw unauthorized();
        const until = new Date(Date.now() + AUDIT_UNLOCK_MS);
        await tx.session.update({
          where: { id: actor.sessionId },
          data: { auditUnlockedUntil: until },
        });
        await recordAudit(tx, "audit.open", actor.admin.id, actor.admin.id, requestId);
        return until;
      });
    },
    async closeAudit(sessionId) {
      await db.session.updateMany({
        where: { id: sessionId },
        data: { auditUnlockedUntil: null },
      });
    },
    async logout(sessionId, requestId) {
      await db.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM sessions WHERE id = ${sessionId}::uuid FOR UPDATE`;
        const session = await tx.session.update({
          where: { id: sessionId },
          data: { revokedAt: new Date() },
        });
        await recordAudit(tx, "auth.logout", session.adminId, session.adminId, requestId);
      });
    },
  };
}
