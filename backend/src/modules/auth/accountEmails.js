// Plantillas de los correos de cuentas. Textos en español; sin datos sensibles salvo
// el enlace de un solo uso, que va en el fragmento (#) para no quedar en registros del servidor.
import { compose, INSTITUTE, limaTime } from "../../infrastructure/mail/template.js";

const ROLE_NAMES = { admin: "Administración", admissions: "Admisión", events: "Eventos" };

export const panelLink = (origin, action, token) =>
  `${origin}/admin/#${action}=${encodeURIComponent(token)}`;

const IGNORE = "Si no esperabas este correo, ignóralo: sin abrir el enlace la cuenta no se activa.";

export function invitationEmail({ admin, token, expiresAt, origin, kind = "invitation" }) {
  const intro = {
    invitation: `Te dieron acceso al panel administrativo del ${INSTITUTE} con el rol ${ROLE_NAMES[admin.role]}.`,
    reissue:
      "Te enviamos un enlace nuevo para activar tu cuenta del panel. Los anteriores ya no sirven.",
    reactivation: `Tu cuenta del panel con el rol ${ROLE_NAMES[admin.role]} fue reactivada.`,
  }[kind];
  return compose({
    template: `account.${kind}`,
    to: admin.email,
    subject:
      kind === "invitation"
        ? `Activa tu cuenta del panel ${INSTITUTE}`
        : `Nuevo enlace de activación · ${INSTITUTE}`,
    greeting: `Hola, ${admin.name}:`,
    lines: [
      intro,
      "Abre el enlace para crear tu contraseña y configurar el autenticador del celular.",
      `El enlace sirve una sola vez y vence el ${limaTime(expiresAt)} (hora de Lima).`,
    ],
    action: { label: "Activar mi cuenta", url: panelLink(origin, "activar", token), code: token },
    closing: [IGNORE],
  });
}

export function recoveryEmail({ admin, token, expiresAt, origin, resetMfa }) {
  return compose({
    template: "account.recovery",
    to: admin.email,
    subject: `Recupera el acceso a tu cuenta · ${INSTITUTE}`,
    greeting: `Hola, ${admin.name}:`,
    lines: [
      "La administración del instituto preparó la recuperación de tu cuenta del panel.",
      resetMfa
        ? "Elegirás una contraseña nueva y volverás a configurar el autenticador del celular."
        : "Elegirás una contraseña nueva; tu autenticador sigue igual.",
      `El enlace sirve una sola vez y vence el ${limaTime(expiresAt)} (hora de Lima).`,
    ],
    action: {
      label: "Elegir contraseña nueva",
      url: panelLink(origin, "recuperar", token),
      code: token,
    },
    closing: ["Si no pediste ayuda para entrar, avisa de inmediato a la administración."],
  });
}

export function passwordChangedEmail({ admin, at = new Date() }) {
  return compose({
    template: "account.password_changed",
    to: admin.email,
    subject: `Tu contraseña cambió · ${INSTITUTE}`,
    greeting: `Hola, ${admin.name}:`,
    lines: [
      `La contraseña de tu cuenta del panel cambió el ${limaTime(at)} (hora de Lima).`,
      "Por seguridad se cerraron tus sesiones abiertas.",
    ],
    closing: ["Si no fuiste tú, avisa de inmediato a la administración del instituto."],
  });
}
