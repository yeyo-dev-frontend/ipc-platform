import { createAccountRecoveryService } from "./accountRecoveryService.js";
import { createMfaService } from "./mfaService.js";
import { digest, newToken } from "./authCrypto.js";
import { createAccessTokenService } from "./accessTokenService.js";
import { createInvitationService } from "./invitationService.js";
import { createLoginService } from "./loginService.js";
import { createRefreshService } from "./refreshService.js";

const disabledMailer = { send: async () => false };

export async function createAuthService(repository, config, mailer = disabledMailer) {
  const tokens = createAccessTokenService(config);
  const mfa = createMfaService(repository, tokens, config);
  const recovery = createAccountRecoveryService(repository, config, mailer);
  const invitations = createInvitationService(repository, { mailer, origin: config.origin });
  // Separa la prueba de reautenticación (contraseña + TOTP) del resto de la entrada.
  const prove = async (actor, { password, code, ...input }) => ({
    proof: await recovery.verifyActor(actor, { password, code }),
    input,
  });
  return {
    listAccounts: repository.listAccounts,
    async deactivateAccount(actor, data, requestId) {
      const { proof, input } = await prove(actor, data);
      return { admin: await repository.deactivateAccount(actor, proof, input.id, requestId) };
    },
    async changeRole(actor, data, requestId) {
      const { proof, input } = await prove(actor, data);
      return {
        admin: await repository.changeRole(actor, proof, input.id, input.role, requestId),
      };
    },
    async reactivateAccount(actor, data, requestId) {
      const { proof, input } = await prove(actor, data);
      const activationToken = newToken();
      const expiresAt = new Date(Date.now() + 24 * 60 * 60_000);
      const admin = await repository.reactivateAccount(
        actor,
        proof,
        input.id,
        digest(activationToken),
        expiresAt,
        requestId,
      );
      return invitations.deliverInvitation({ admin, activationToken, expiresAt }, "reactivation");
    },
    ...mfa,
    ...recovery,
    bootstrap: invitations.bootstrap,
    reissue: invitations.reissue,
    activate: invitations.activate,
    async register(actor, data, requestId) {
      const { proof, input } = await prove(actor, data);
      return invitations.register(actor, input, requestId, proof);
    },
    ...(await createLoginService(repository, mfa)),
    ...createRefreshService(repository, tokens, config),
    markActive: (actor) => repository.markActive(actor.sessionId),
    // Auditoría: contraseña + código nuevo abren una ventana breve para esta sesión.
    async openAudit(actor, data, requestId) {
      const proof = await recovery.verifyActor(actor, data);
      return { unlockedUntil: await repository.openAudit(actor, proof, requestId) };
    },
    closeAudit: (actor) => repository.closeAudit(actor.sessionId),
    async authenticate(token) {
      const claims = await tokens.verify(token);
      const actor = await repository.session(claims.sid, claims.sub);
      return {
        ...actor,
        csrfToken: tokens.csrf(claims.sid),
      };
    },
    // Endpoints públicos (login, MFA, activación, recuperación): tope global amplio y por IP.
    async throttle(ip) {
      await repository.limit(digest("global-auth"), 1000, 15 * 60_000);
      await repository.limit(digest("ip:" + ip), 30, 15 * 60_000);
    },
    // Operaciones con sesión ya autenticada: tope por cuenta, sin consumir los cupos públicos.
    async throttleAccount(adminId) {
      await repository.limit(digest("admin-ops:" + adminId), 60, 15 * 60_000);
    },
    async throttleRefresh(ip) {
      await repository.limit(digest("refresh-global"), 600, 15 * 60_000);
      await repository.limit(digest("refresh-ip:" + ip), 120, 15 * 60_000);
    },
    async throttleMediaUpload(ip, adminId) {
      await repository.limit(digest("media-upload-global"), 300, 15 * 60_000);
      await repository.limit(digest("media-upload-ip:" + ip), 60, 15 * 60_000);
      if (adminId) {
        await repository.limit(digest("media-upload-account:" + adminId), 60, 15 * 60_000);
      }
    },
    async throttlePublicInquiry(ip) {
      await repository.limit(digest("inquiry-global"), 100, 15 * 60_000);
      await repository.limit(digest("inquiry-ip:" + ip), 5, 15 * 60_000);
    },
    async releasePublicInquiry(ip) {
      await repository.release(digest("inquiry-global"));
      await repository.release(digest("inquiry-ip:" + ip));
    },
  };
}
