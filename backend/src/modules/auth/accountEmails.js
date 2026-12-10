// Plantillas de los correos de cuentas. Textos en español; sin datos sensibles salvo
// el enlace de un solo uso, que va en el fragmento (#) para no quedar en registros del servidor.
const INSTITUTE = "Instituto Privado Celendín";
const ROLE_NAMES = { admin: "Administración", admissions: "Admisión", events: "Eventos" };

const escape = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char],
  );

const limaTime = (date) =>
  new Intl.DateTimeFormat("es-PE", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "America/Lima",
  }).format(date);

export const panelLink = (origin, action, token) =>
  `${origin}/admin/#${action}=${encodeURIComponent(token)}`;

function compose({ template, to, subject, greeting, lines, action, closing }) {
  const textParts = [greeting, "", ...lines];
  if (action) textParts.push("", `${action.label}: ${action.url}`);
  if (action?.code) textParts.push("", `Si el enlace no abre, usa este código: ${action.code}`);
  textParts.push("", ...closing, "", `— ${INSTITUTE}`);
  const button = action
    ? `<p style="margin:24px 0"><a href="${escape(action.url)}" style="background:#0b1528;color:#fff;padding:12px 20px;border-radius:6px;text-decoration:none;font-weight:600">${escape(action.label)}</a></p>` +
      (action.code
        ? `<p style="font-size:13px;color:#555">Si el botón no funciona, usa este código en el panel:<br><code style="font-size:14px">${escape(action.code)}</code></p>`
        : "")
    : "";
  const html = `<!doctype html><html lang="es"><body style="font-family:Arial,sans-serif;color:#1d2433;line-height:1.5;max-width:560px;margin:0 auto;padding:24px">
<p style="font-size:13px;color:#555;border-bottom:3px solid #f28c28;padding-bottom:8px">${INSTITUTE} · Panel administrativo</p>
<p>${escape(greeting)}</p>
${lines.map((line) => `<p>${escape(line)}</p>`).join("\n")}
${button}
${closing.map((line) => `<p style="font-size:13px;color:#555">${escape(line)}</p>`).join("\n")}
</body></html>`;
  return { template, to, subject, text: textParts.join("\n"), html };
}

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
