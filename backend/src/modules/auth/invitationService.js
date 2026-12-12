import { digest, hashPassword, newToken } from "./authCrypto.js";
import { invitationEmail } from "./accountEmails.js";

const disabledMailer = { send: async () => false };

// El enlace llega al correo de la persona: solo quien recibe ese correo puede activar la cuenta,
// así que activarla confirma que la dirección existe. El código se devuelve también al panel
// como respaldo por si el correo no llega (emailSent indica si se envió).
export function createInvitationService(repository, { mailer = disabledMailer, origin } = {}) {
  const deliver = async (result, kind) => ({
    ...result,
    emailSent: await mailer.send(
      invitationEmail({
        admin: result.admin,
        token: result.activationToken,
        expiresAt: result.expiresAt,
        origin,
        kind,
      }),
    ),
  });
  const invite = async (data, actor, requestId, proof) => {
    const token = newToken();
    const expiresAt = new Date(Date.now() + 24 * 60 * 60_000);
    const account = { ...data, isActive: false, passwordHash: await hashPassword(newToken()) };
    const admin = actor
      ? await repository.register(actor, proof, account, digest(token), expiresAt, requestId)
      : await repository.bootstrap(account, digest(token), expiresAt);
    return deliver({ admin, activationToken: token, expiresAt }, "invitation");
  };
  return {
    deliverInvitation: deliver,
    bootstrap: (data) => invite({ ...data, role: "admin" }),
    register: (actor, data, requestId, proof) => invite(data, actor, requestId, proof),
    async reissue(email, actor, requestId = "cli") {
      const activationToken = newToken();
      const expiresAt = new Date(Date.now() + 24 * 60 * 60_000);
      const admin = await repository.reissue(
        email,
        digest(activationToken),
        expiresAt,
        actor,
        requestId,
      );
      return deliver({ admin, activationToken, expiresAt }, "reissue");
    },
    async activate(data, requestId) {
      return repository.activate(digest(data.token), await hashPassword(data.password), requestId);
    },
  };
}
