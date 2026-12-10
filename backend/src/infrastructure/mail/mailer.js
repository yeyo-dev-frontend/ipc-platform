import nodemailer from "nodemailer";
import { logError } from "../logging.js";

// Envío de correo con tres modos:
// - smtp: hay MAIL_SMTP_HOST (Brevo, Cloudflare, Gmail, Mailpit…); se cambia de servicio solo con variables.
// - log: desarrollo sin SMTP; escribe el correo en la consola en lugar de enviarlo.
// - disabled: sin SMTP fuera de desarrollo (y en pruebas); nada sale y el panel muestra el código.
// send() nunca lanza: si falla devuelve false y el flujo sigue con la entrega manual de respaldo.
export function createMailer(config, { transport } = {}) {
  const mail = config?.mail;
  if (mail || transport) {
    const transporter =
      transport ??
      nodemailer.createTransport({
        host: mail.host,
        port: mail.port,
        secure: mail.secure,
        ...(mail.user && { auth: { user: mail.user, pass: mail.password } }),
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 15_000,
      });
    return {
      mode: "smtp",
      async send(message) {
        try {
          await transporter.sendMail({ from: mail?.from, ...message });
          return true;
        } catch (error) {
          // responseCode/command (p. ej. 535 en AUTH) ayudan a diagnosticar sin exponer datos.
          logError("mail.failed", error, {
            template: message.template,
            ...(error?.responseCode && { smtpCode: error.responseCode }),
            ...(typeof error?.command === "string" && { smtpCommand: error.command }),
          });
          return false;
        }
      },
    };
  }
  if (config?.nodeEnv === "development") {
    return {
      mode: "log",
      async send(message) {
        console.info(
          JSON.stringify({
            event: "mail.logged",
            to: message.to,
            subject: message.subject,
            text: message.text,
          }),
        );
        return true;
      },
    };
  }
  return { mode: "disabled", send: async () => false };
}
